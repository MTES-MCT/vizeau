import { useRef } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { fr } from '@codegouvfr/react-dsfr'
import { sortBy } from 'lodash-es'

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

  const evolution = sortBy(surface_agricole_bio?.evolution, 'annee')
  const years = evolution.map(({ annee }) => annee)
  const { from, to, setRange } = useYearRange(years)

  const period = evolution.filter(({ annee }) => annee >= from && annee <= to)
  const yearFilter = <YearRangeFilter years={years} from={from} to={to} onChange={setRange} />

  if (period.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {yearFilter}
        <EmptyPlaceholder
          illustrativeIcon="fr-icon-line-chart-fill"
          label="Aucune donnée d'évolution de l'agriculture bio n'est disponible."
        />
      </div>
    )
  }

  const surfaces = period.map(({ surface }) => surface)
  const firstYear = period[0].annee
  const lastYear = period[period.length - 1].annee
  const percent = getEvolutionPercent(surfaces)
  const title =
    percent === null
      ? `Agriculture bio en ${lastYear}`
      : `Agriculture bio : ${formatEvolution(percent)} entre ${firstYear} et ${lastYear}`

  return (
    <div className="flex flex-col gap-4">
      {yearFilter}

      <ChartFrame
        title={title}
        subtitle="Surface en agriculture biologique dans l'AAC (hectares)"
        onExport={handleExport}
        exportLabel="Télécharger le graphique de l'agriculture bio"
      >
        <EvolutiveChartLine
          ref={chartRef}
          chartItems={{
            labels: period.map(({ annee }) => annee),
            datasets: [
              {
                label: 'Agriculture bio',
                data: surfaces,
                borderColor: BIO_COLOR,
                backgroundColor: BIO_COLOR,
              },
            ],
          }}
          unit="ha"
          yAxisUnit="ha"
        />
      </ChartFrame>
    </div>
  )
}
