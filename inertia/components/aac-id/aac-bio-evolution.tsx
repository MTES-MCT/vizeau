import { useMemo, useRef } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { fr } from '@codegouvfr/react-dsfr'

import ChartFrame from '~/ui/Charts/ChartFrame'
import YearRangeFilter from '~/ui/YearRangeFilter'
import { useYearRange } from '~/hooks/use_year_range'
import EmptyPlaceholder from '~/ui/EmptyPlaceholder'
import EvolutiveChartLine from '~/ui/Charts/EvolutiveChartLine'
import { formatEvolution, getEvolutionPercent } from '~/functions/evolution'
import { useExportGraph } from '~/hooks/use_export_graph'
import type { AacJson } from '#types/aac'

const BIO_COLOR = fr.colors.getHex({ isDark: false }).options.greenBourgeon.sun425moon759.default

export type AacBioEvolutionProps = Pick<AacJson, 'surface_agricole_bio'>

export default function AacBioEvolution({ surface_agricole_bio }: AacBioEvolutionProps) {
  const chartRef = useRef<ChartJS<'line'> | undefined>(undefined)
  const handleExport = useExportGraph(chartRef, 'evolution-agriculture-bio.png')

  const evolution = useMemo(
    () => [...(surface_agricole_bio?.evolution ?? [])].sort((a, b) => a.annee - b.annee),
    [surface_agricole_bio]
  )
  const years = evolution.map((entry) => entry.annee)

  const { from, to, setRange } = useYearRange(years)

  const { period, surfaces, chartItems } = useMemo(() => {
    const periodEntries = evolution.filter((entry) => entry.annee >= from && entry.annee <= to)
    const periodSurfaces = periodEntries.map((entry) => entry.surface)
    return {
      period: periodEntries,
      surfaces: periodSurfaces,
      chartItems: {
        labels: periodEntries.map((entry) => entry.annee),
        datasets: [
          {
            label: 'Agriculture bio',
            data: periodSurfaces.map((surface) => Math.round(surface)),
            borderColor: BIO_COLOR,
            backgroundColor: BIO_COLOR,
          },
        ],
      },
    }
  }, [evolution, from, to])

  if (evolution.length === 0) {
    return (
      <EmptyPlaceholder
        illustrativeIcon="fr-icon-line-chart-fill"
        label="Aucune donnée d'évolution de l'agriculture bio n'est disponible pour cette AAC."
      />
    )
  }

  const firstYear = period[0]?.annee ?? from
  const lastYear = period[period.length - 1]?.annee ?? to
  const span = firstYear === lastYear ? String(firstYear) : `${firstYear}–${lastYear}`
  const percent = getEvolutionPercent(surfaces)
  const title =
    percent !== null && firstYear !== lastYear
      ? `Agriculture bio : ${formatEvolution(percent)} entre ${firstYear} et ${lastYear}`
      : `Agriculture bio en ${span}`

  const yMin = surfaces.length > 0 ? Math.floor((Math.min(...surfaces) * 0.9) / 1000) * 1000 : 0

  return (
    <div className="flex flex-col gap-4">
      {years.length > 1 && (
        <YearRangeFilter
          min={years[0]}
          max={years[years.length - 1]}
          from={from}
          to={to}
          onChange={setRange}
        />
      )}

      <ChartFrame
        title={title}
        subtitle="Surface en agriculture biologique dans l'AAC (hectares)"
        onExport={handleExport}
        exportLabel="Télécharger le graphique"
      >
        <EvolutiveChartLine
          ref={chartRef}
          chartItems={chartItems}
          unit="ha"
          legendSize="sm"
          yAxisUnit="ha"
          yMin={yMin}
          pointBorder
        />
      </ChartFrame>
    </div>
  )
}
