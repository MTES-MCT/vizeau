import { forwardRef, useMemo, useState, type ReactNode } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'

import Doughnut from '~/ui/Charts/Doughnut'
import DataTable, { type DataTableColumn, type DataTableRow } from '~/ui/DataTable'
import { formatHectares } from '~/functions/surface'

const TOP_COUNT = 9
// Gris des éléments regroupés : couleur fixe, comme celles des segments, qui ne suit pas le mode sombre
export const OTHER_COLOR = fr.colors.getHex({ isDark: false }).options.grey._900_175.default
const OTHER_ROW_ID = '__autres'

export type RepartitionItem = {
  id: string
  label: string
  surface: number
  color: string
  // Cellules des colonnes supplémentaires, par clé de colonne
  cells?: Record<string, ReactNode>
}

export type AacRepartitionDoughnutTableProps = {
  items: RepartitionItem[]
  // Total sur lequel les parts sont calculées
  total: number
  labelColumn: string
  extraColumns?: DataTableColumn[]
  // Libellé de la ligne qui regroupe les éléments au-delà des 9 premiers
  otherLabel: (count: number) => string
  countLabel: (count: number) => string
  centerLabel: { value: string; caption: string }
  search?: {
    placeholder: string
    // `query` est en minuscules
    matches: (item: RepartitionItem, query: string) => boolean
  }
}

function formatPart(value: number): string {
  if (value > 0 && value < 0.1) return '< 0,1 %'
  return `${value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export default forwardRef<ChartJS<'doughnut'> | undefined, AacRepartitionDoughnutTableProps>(
  function AacRepartitionDoughnutTable(
    { items, total, labelColumn, extraColumns = [], otherLabel, countLabel, centerLabel, search },
    ref
  ) {
    const [detailed, setDetailed] = useState(false)
    const [query, setQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState<number | null>(null)

    const top = items.slice(0, TOP_COUNT)
    const rest = items.slice(TOP_COUNT)
    const restSurface = rest.reduce((sum, item) => sum + item.surface, 0)
    const part = (surface: number) => (total > 0 ? (surface / total) * 100 : 0)

    const chartItems = useMemo(
      () => [
        ...top.map((item) => ({
          label: item.label,
          data: item.surface,
          backgroundColor: item.color,
        })),
        ...(rest.length > 0
          ? [{ label: otherLabel(rest.length), data: restSurface, backgroundColor: OTHER_COLOR }]
          : []),
      ],
      [items]
    )

    // Segment de l'anneau de chaque ligne : les éléments regroupés renvoient au segment « Autres »
    const segmentIndexByRowId = new Map<string, number>([
      ...top.map((item, index): [string, number] => [item.id, index]),
      ...rest.map((item): [string, number] => [item.id, TOP_COUNT]),
      [OTHER_ROW_ID, TOP_COUNT],
    ])

    const toRow = (item: RepartitionItem, color: string): DataTableRow => ({
      id: item.id,
      color,
      sortValues: { surface: item.surface, part: item.surface },
      cells: {
        label: item.label,
        ...item.cells,
        surface: formatHectares(item.surface),
        part: formatPart(part(item.surface)),
      },
    })

    const normalizedQuery = query.trim().toLowerCase()
    const rows: DataTableRow[] =
      detailed || normalizedQuery !== ''
        ? items
            .filter(
              (item) => normalizedQuery === '' || !search || search.matches(item, normalizedQuery)
            )
            .map((item) =>
              toRow(item, segmentIndexByRowId.get(item.id) === TOP_COUNT ? OTHER_COLOR : item.color)
            )
        : [
            ...top.map((item) => toRow(item, item.color)),
            ...(rest.length > 0
              ? [
                  {
                    id: OTHER_ROW_ID,
                    color: OTHER_COLOR,
                    emphasis: true,
                    cells: {
                      label: otherLabel(rest.length),
                      surface: formatHectares(restSurface),
                      part: formatPart(part(restSurface)),
                    },
                  },
                ]
              : []),
          ]

    const columns: DataTableColumn[] = [
      { key: 'label', label: labelColumn, sortable: true },
      ...extraColumns,
      { key: 'surface', label: 'Surface (ha)', align: 'right', width: '145px', sortable: true },
      { key: 'part', label: 'Part', align: 'right', width: '100px', sortable: true },
    ]

    const activeRowId =
      activeIndex === null
        ? null
        : (top[activeIndex]?.id ?? (rest.length > 0 ? OTHER_ROW_ID : null))

    return (
      <div className="flex flex-wrap gap-6 items-start">
        <div className="shrink-0 mx-auto" style={{ width: 220, height: 220 }}>
          <Doughnut
            ref={ref}
            chartItems={chartItems}
            unit="ha"
            hideLegend
            segmentBorder
            formatValue={formatHectares}
            centerLabel={centerLabel}
            activeIndex={activeIndex}
            onHoverIndex={setActiveIndex}
          />
        </div>
        <div className="flex flex-col gap-2 flex-1 min-w-0" style={{ flexBasis: 280 }}>
          {search && (
            <input
              className="fr-input"
              type="search"
              placeholder={search.placeholder}
              aria-label={search.placeholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
          <div className="flex justify-between items-center gap-2">
            <span
              className="fr-text--sm fr-mb-0"
              style={{ color: fr.colors.decisions.text.mention.grey.default }}
            >
              {countLabel(items.length)}
            </span>
            {rest.length > 0 && normalizedQuery === '' && (
              <Button
                priority="tertiary no outline"
                size="small"
                onClick={() => setDetailed(!detailed)}
              >
                {detailed ? 'Masquer le détail' : 'Afficher le détail'}
              </Button>
            )}
          </div>
          {rows.length > 0 ? (
            <DataTable
              columns={columns}
              rows={rows}
              caption={`${labelColumn} : surface et part`}
              activeRowId={activeRowId}
              onRowHover={(id) =>
                setActiveIndex(id === null ? null : (segmentIndexByRowId.get(id) ?? null))
              }
            />
          ) : (
            <p
              className="fr-text--sm fr-mb-0"
              style={{ color: fr.colors.decisions.text.mention.grey.default }}
            >
              Aucun résultat ne correspond à la recherche.
            </p>
          )}
        </div>
      </div>
    )
  }
)
