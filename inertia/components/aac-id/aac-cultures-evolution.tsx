import { useMemo } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import { orderBy } from 'lodash-es'

import ChartFrame from '~/ui/Charts/ChartFrame'
import YearRangeFilter from '~/ui/YearRangeFilter'
import { useYearRange } from '~/hooks/use_year_range'
import SparklineCard from '~/ui/Charts/SparklineCard'
import DataTable, { type DataTableColumn } from '~/ui/DataTable'
import EmptyPlaceholder from '~/ui/EmptyPlaceholder'
import { getCultureColorByLabel } from '~/functions/cultures_group'
import { formatHectares } from '~/functions/surface'
import {
  formatEvolution,
  getEvolutionColor,
  getEvolutionPercent,
  lastNonNullIndex,
} from '~/functions/evolution'
import { downloadCsv } from '~/functions/download_csv'
import { urlFor } from '~/client'
import type { AacJson } from '#types/aac'

const MULTIPLES_COUNT = 7

export type AacCulturesEvolutionProps = Pick<AacJson, 'code' | 'culture_evolution'>

type Serie = { label: string; color: string; values: (number | null)[] }

export default function AacCulturesEvolution({
  code,
  culture_evolution,
}: AacCulturesEvolutionProps) {
  const { years, series } = useMemo(() => {
    const repartition = culture_evolution?.repartition
    if (!repartition) return { years: [] as number[], series: [] as Serie[] }

    const yearKeys = Object.keys(repartition).sort((a, b) => Number(a) - Number(b))
    const labels = [...new Set(yearKeys.flatMap((year) => Object.keys(repartition[year] ?? {})))]
    const allSeries = labels
      .map((label) => ({
        label,
        color: getCultureColorByLabel(label),
        // Une culture absente d'une année du RPG y couvre 0 ha
        values: yearKeys.map((year) => {
          const yearData = repartition[year]
          return yearData ? (yearData[label]?.surface_ha ?? 0) : null
        }),
      }))
      .filter((serie) => serie.values.some((value) => value !== null && value > 0))

    return { years: yearKeys.map(Number), series: allSeries }
  }, [culture_evolution])

  const { from, to, setRange } = useYearRange(years)

  const { periodYears, top, rest } = useMemo(() => {
    // Filtre par valeur : les bornes du curseur peuvent tomber sur une année sans données
    const inPeriod = years.map((year) => year >= from && year <= to)
    const restricted = series
      .map((serie) => ({ ...serie, values: serie.values.filter((_, index) => inPeriod[index]) }))
      .filter((serie) => serie.values.some((value) => value !== null && value > 0))
    const sorted = orderBy(
      restricted,
      (serie) => serie.values[lastNonNullIndex(serie.values)] ?? 0,
      'desc'
    )
    return {
      periodYears: years.filter((_, index) => inPeriod[index]),
      top: sorted.slice(0, MULTIPLES_COUNT),
      rest: sorted.slice(MULTIPLES_COUNT),
    }
  }, [years, series, from, to])

  if (years.length === 0 || series.length === 0) {
    return (
      <EmptyPlaceholder
        illustrativeIcon="fr-icon-line-chart-fill"
        label="Aucune donnée d'évolution des cultures n'est disponible pour cette AAC."
      />
    )
  }

  const yearFilter = years.length > 1 && (
    <YearRangeFilter
      min={years[0]}
      max={years[years.length - 1]}
      from={from}
      to={to}
      onChange={setRange}
    />
  )

  if (periodYears.length === 0 || top.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {yearFilter}
        <EmptyPlaceholder
          illustrativeIcon="fr-icon-line-chart-fill"
          label="Aucune donnée d'évolution des cultures n'est disponible sur cette période."
        />
      </div>
    )
  }

  const firstYear = periodYears[0]
  const lastYear = periodYears[periodYears.length - 1]
  const hasPeriod = periodYears.length > 1
  const span = hasPeriod ? `${firstYear}–${lastYear}` : String(firstYear)

  const strongest = orderBy(
    top
      .map((serie) => ({ serie, percent: getEvolutionPercent(serie.values) }))
      .filter((entry): entry is { serie: Serie; percent: number } => entry.percent !== null),
    (entry) => Math.abs(entry.percent),
    'desc'
  )[0]

  const title =
    strongest && hasPeriod
      ? `${strongest.serie.label} : ${formatEvolution(strongest.percent)} entre ${firstYear} et ${lastYear}`
      : `Surfaces des ${top.length} principales cultures en ${lastYear}`
  const subtitle = `${strongest && hasPeriod ? `Plus forte variation parmi les ${top.length} principales cultures. ` : ''}Surfaces en hectares, ${span}. Chaque courbe a sa propre échelle.`

  const columns: DataTableColumn[] = [
    { key: 'label', label: 'Types de cultures', width: '200px' },
    ...periodYears.map((year): DataTableColumn => ({
      key: String(year),
      label: String(year),
      align: 'right',
      width: '72px',
    })),
    {
      key: 'evolution',
      label: hasPeriod ? `Évol. ${firstYear}–${String(lastYear).slice(2)}` : 'Évol.',
      align: 'right',
      width: '110px',
    },
  ]

  const rows = rest.map((serie) => {
    const percent = getEvolutionPercent(serie.values)
    return {
      id: serie.label,
      color: serie.color,
      cells: {
        label: serie.label,
        ...Object.fromEntries(
          periodYears.map((year, index) => {
            const value = serie.values[index]
            return [String(year), value === null ? '–' : formatHectares(value)]
          })
        ),
        evolution: (
          <strong style={{ color: getEvolutionColor(percent) }}>{formatEvolution(percent)}</strong>
        ),
      },
    }
  })

  const greyText = fr.colors.decisions.text.mention.grey.default

  return (
    <div className="flex flex-col gap-4">
      {yearFilter}

      <ChartFrame
        title={title}
        subtitle={subtitle}
        source={`Source : RPG ${span}`}
        onExport={() => {
          downloadCsv(urlFor('aac.export.cultureEvolution', { code })).catch((error) => {
            console.error(error)
          })
        }}
        exportLabel="Télécharger les données d'évolution (CSV)"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {top.map((serie) => (
            <SparklineCard
              key={serie.label}
              label={serie.label}
              color={serie.color}
              years={periodYears}
              values={serie.values}
            />
          ))}
          {rest.length > 0 && (
            <div
              className="fr-p-3v flex items-center justify-center gap-2 text-center"
              style={{
                backgroundColor: fr.colors.decisions.background.alt.grey.default,
                color: greyText,
              }}
            >
              <span className="fr-icon-table-line" aria-hidden="true" />
              <p className="fr-text--sm fr-mb-0">
                <strong>
                  {rest.length} autre{rest.length > 1 ? 's' : ''} culture
                  {rest.length > 1 ? 's' : ''}
                </strong>
                <br />
                dans le tableau ci-dessous
              </p>
            </div>
          )}
        </div>

        {rest.length > 0 && (
          <div className="flex flex-col gap-2 fr-mt-3w">
            <h5 className="fr-text--md fr-mb-0">
              Autres cultures ({rest.length}), surfaces en hectares
            </h5>
            <DataTable
              columns={columns}
              rows={rows}
              caption={`Autres cultures, surfaces en hectares, ${span}`}
              stickyFirstColumn
              stickyLastColumn
            />
          </div>
        )}
      </ChartFrame>
    </div>
  )
}
