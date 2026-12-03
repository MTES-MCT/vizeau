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
const UNLISTED_ROW_ID = '__non_detailles'

export type RepartitionItem = {
  id: string
  label: string
  surface: number
  color: string
  cells?: Record<string, ReactNode>
}

export type AacRepartitionDoughnutTableProps = {
  items: RepartitionItem[]
  total: number
  labelColumn: string
  extraColumns?: DataTableColumn[]
  otherLabel: (count: number) => string
  countLabel: (count: number) => string
  centerLabel: { value: string; caption: string }
  // Éléments comptés dans le total mais absents de `items` : regroupés avec les « Autres »
  unlisted?: { count: number; surface: number; label: string }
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
    {
      items,
      total,
      labelColumn,
      extraColumns = [],
      otherLabel,
      countLabel,
      centerLabel,
      unlisted,
      search,
    },
    ref
  ) {
    const [detailed, setDetailed] = useState(false)
    const [query, setQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState<number | null>(null)
    const [hoveredRowId, setHoveredRowId] = useState<string | null>(null)

    const top = items.slice(0, TOP_COUNT)
    const rest = items.slice(TOP_COUNT)
    const otherCount = rest.length + (unlisted?.count ?? 0)
    const otherSurface =
      rest.reduce((sum, item) => sum + item.surface, 0) + (unlisted?.surface ?? 0)
    const otherIndex = top.length
    const otherRowLabel = otherLabel(otherCount)
    const part = (surface: number) => (total > 0 ? (surface / total) * 100 : 0)

    // Mémoïsé (top et les « Autres » dérivent de items et unlisted) : l'anneau se redessine
    // dès que ses données changent de référence
    const chartItems = useMemo(
      () => [
        ...top.map((item) => ({
          label: item.label,
          data: item.surface,
          backgroundColor: item.color,
        })),
        ...(otherCount > 0
          ? [{ label: otherRowLabel, data: otherSurface, backgroundColor: OTHER_COLOR }]
          : []),
      ],
      [items, unlisted, otherRowLabel]
    )

    // Segment de l'anneau de chaque ligne : les éléments regroupés renvoient au segment « Autres »
    const segmentIndexByRowId = new Map<string, number>([
      ...top.map((item, index): [string, number] => [item.id, index]),
      ...rest.map((item): [string, number] => [item.id, otherIndex]),
      [OTHER_ROW_ID, otherIndex],
      [UNLISTED_ROW_ID, otherIndex],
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

    const groupRow = (id: string, label: string, surface: number): DataTableRow => ({
      id,
      color: OTHER_COLOR,
      emphasis: true,
      cells: { label, surface: formatHectares(surface), part: formatPart(part(surface)) },
    })

    const normalizedQuery = query.trim().toLowerCase()
    const expanded = detailed || normalizedQuery !== ''
    const rows: DataTableRow[] = expanded
      ? [
          ...items
            .filter(
              (item) => normalizedQuery === '' || !search || search.matches(item, normalizedQuery)
            )
            .map((item) =>
              toRow(
                item,
                segmentIndexByRowId.get(item.id) === otherIndex ? OTHER_COLOR : item.color
              )
            ),
          ...(unlisted && unlisted.count > 0 && normalizedQuery === ''
            ? [groupRow(UNLISTED_ROW_ID, unlisted.label, unlisted.surface)]
            : []),
        ]
      : [
          ...top.map((item) => toRow(item, item.color)),
          ...(otherCount > 0 ? [groupRow(OTHER_ROW_ID, otherRowLabel, otherSurface)] : []),
        ]

    const columns: DataTableColumn[] = [
      { key: 'label', label: labelColumn, sortable: true },
      ...extraColumns,
      { key: 'surface', label: 'Surface (ha)', align: 'right', width: '145px', sortable: true },
      { key: 'part', label: 'Part', align: 'right', width: '100px', sortable: true },
    ]

    // La ligne survolée prime : en mode détaillé, plusieurs lignes partagent le segment « Autres »
    const activeRowId =
      hoveredRowId ??
      (activeIndex === null
        ? null
        : (top[activeIndex]?.id ?? (otherCount > 0 && !expanded ? OTHER_ROW_ID : null)))

    return (
      <div className="flex flex-wrap gap-10 items-center">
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
            onHoverIndex={(index) => {
              setHoveredRowId(null)
              setActiveIndex(index)
            }}
          />
        </div>
        <div className="flex flex-col gap-5 flex-1 min-w-0" style={{ flexBasis: 280 }}>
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
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center gap-2">
              <span
                className="fr-text--xs fr-mb-0"
                style={{ color: fr.colors.decisions.text.mention.grey.default }}
              >
                {countLabel(items.length + (unlisted?.count ?? 0))}
              </span>
              {otherCount > 0 && normalizedQuery === '' && (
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
                onRowHover={(id) => {
                  setHoveredRowId(id)
                  setActiveIndex(id === null ? null : (segmentIndexByRowId.get(id) ?? null))
                }}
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
      </div>
    )
  }
)
