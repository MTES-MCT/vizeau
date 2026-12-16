import { fr } from '@codegouvfr/react-dsfr'
import { maxBy, orderBy, uniq } from 'lodash-es'

import ChartFrame from '~/ui/Charts/ChartFrame'
import YearRangeFilter from '~/ui/YearRangeFilter'
import { useYearRange } from '~/hooks/use_year_range'
import Sparkline from '~/ui/Charts/Sparkline'
import SparklineCard from '~/ui/Charts/SparklineCard'
import DataTable, { type DataTableColumn, type DataTableRow } from '~/ui/DataTable'
import EmptyPlaceholder from '~/ui/EmptyPlaceholder'
import { getCultureColorByLabel } from '~/functions/cultures_group'
import { formatHectares } from '~/functions/surface'
import { formatEvolution, getEvolutionColor, getEvolutionPercent } from '~/functions/evolution'
import { downloadCsv } from '~/functions/download_csv'
import { urlFor } from '~/client'
import type { AacJson } from '#types/aac'

const MULTIPLES_COUNT = 7

export type AacCulturesEvolutionProps = Pick<AacJson, 'code' | 'culture_evolution'>

export default function AacCulturesEvolution({
  code,
  culture_evolution,
}: AacCulturesEvolutionProps) {
  const repartition = culture_evolution?.repartition ?? {}
  // Une année sans aucune donnée est présente dans le fichier, mais vaut null
  const years = Object.keys(repartition)
    .filter((year) => repartition[year])
    .map(Number)
    .sort((a, b) => a - b)
  const { from, to, setRange } = useYearRange(years)

  const periodYears = years.filter((year) => year >= from && year <= to)
  const lastIndex = periodYears.length - 1
  const series = uniq(periodYears.flatMap((year) => Object.keys(repartition[year])))
    .map((label) => {
      const values = periodYears.map((year) => repartition[year][label]?.surface_ha ?? 0)
      return {
        label,
        color: getCultureColorByLabel(label),
        values,
        evolution: getEvolutionPercent(values),
      }
    })
    .filter(({ values }) => values.some((value) => value > 0))
  const sortedSeries = orderBy(series, ({ values }) => values[lastIndex], 'desc')
  const top = sortedSeries.slice(0, MULTIPLES_COUNT)
  const rest = sortedSeries.slice(MULTIPLES_COUNT)

  const yearFilter = <YearRangeFilter years={years} from={from} to={to} onChange={setRange} />

  if (top.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {yearFilter}
        <EmptyPlaceholder
          illustrativeIcon="fr-icon-line-chart-fill"
          label="Aucune donnée d'évolution des cultures n'est disponible."
        />
      </div>
    )
  }

  const firstYear = periodYears[0]
  const lastYear = periodYears[lastIndex]
  const hasPeriod = periodYears.length > 1
  const span = hasPeriod ? `${firstYear}–${lastYear}` : String(firstYear)

  const strongest = maxBy(top, ({ evolution }) => (evolution === null ? null : Math.abs(evolution)))
  const title = strongest
    ? `${strongest.label} : ${formatEvolution(strongest.evolution)} entre ${firstYear} et ${lastYear}`
    : `Surfaces des principales cultures en ${lastYear}`
  const subtitle = `${strongest ? 'Plus forte variation parmi les principales cultures. ' : ''}Surfaces en hectares, ${span}. Chaque courbe a sa propre échelle.`

  const columns: DataTableColumn[] = [
    { key: 'label', label: 'Types de cultures' },
    ...periodYears.map((year): DataTableColumn => ({
      key: String(year),
      label: String(year),
      align: 'right',
    })),
    {
      key: 'evolution',
      label: hasPeriod ? `Évol. ${firstYear}–${String(lastYear).slice(2)}` : 'Évol.',
      align: 'right',
    },
  ]

  const rows = rest.map(({ label, color, values, evolution }) => ({
    id: label,
    color,
    cells: {
      label,
      ...Object.fromEntries(
        periodYears.map((year, index) => [year, formatHectares(values[index])])
      ),
      evolution: (
        <strong style={{ color: getEvolutionColor(evolution) }}>
          {formatEvolution(evolution)}
        </strong>
      ),
    },
  }))

  const renderSparkline = (row: DataTableRow) => {
    const serie = rest.find(({ label }) => label === row.id)
    return serie && <Sparkline {...serie} years={periodYears} />
  }

  return (
    <div className="flex flex-col gap-4">
      {yearFilter}

      <ChartFrame
        title={title}
        subtitle={subtitle}
        source={`Source : RPG ${span}`}
        onExport={() => {
          downloadCsv(urlFor('aac.export.cultureEvolution', { code })).catch(console.error)
        }}
        exportLabel="Télécharger les données d'évolution (CSV)"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {top.map((serie) => (
            <SparklineCard key={serie.label} {...serie} years={periodYears} />
          ))}
          {rest.length > 0 && (
            <div
              className="fr-p-3v flex items-center justify-center gap-2 text-center"
              style={{
                backgroundColor: fr.colors.decisions.background.alt.grey.default,
                color: fr.colors.decisions.text.mention.grey.default,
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
            <h6 className="fr-text--md fr-mb-0">
              Autres cultures ({rest.length}), surfaces en hectares
            </h6>
            <DataTable
              columns={columns}
              rows={rows}
              caption={`Autres cultures, surfaces en hectares, ${span}`}
              stickyFirstColumn
              actionsLabel="Courbe d'évolution"
              detailLabel={(row) => `Courbe d'évolution : ${row.id}`}
              renderDetail={hasPeriod ? renderSparkline : undefined}
            />
          </div>
        )}
      </ChartFrame>
    </div>
  )
}
