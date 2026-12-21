import { Fragment, useId, useState, type MouseEvent, type ReactNode } from 'react'
import { cx } from '@codegouvfr/react-dsfr/tools/cx'
import ColorSwatch from '~/ui/ColorSwatch'

import './data-table.css'

const SCROLL_THRESHOLD = 10

export type DataTableColumn = {
  key: string
  label: string
  // Remplace le libellé à l'écran. Seule une colonne triable garde le libellé pour les lecteurs d'écran, via son bouton de tri
  header?: ReactNode
  align?: 'left' | 'right'
  // Réservé aux colonnes numériques
  sortable?: boolean
}

export type DataTableRow = {
  id: string
  cells: Record<string, ReactNode>
  // Valeurs de tri par clé de colonne, à fournir quand la cellule n'est pas une chaîne ou un nombre brut
  sortValues?: Record<string, string | number>
  color?: string
  emphasis?: boolean
}

export type DataTableSortDirection = 'ascending' | 'descending'
export type DataTableSort = { key: string; direction: DataTableSortDirection }

export type DataTableProps = {
  columns: DataTableColumn[]
  rows: DataTableRow[]
  caption?: string
  defaultSort?: DataTableSort
  firstSortDirection?: DataTableSortDirection
  isMultiline?: boolean
  hasMaxHeight?: boolean
  stickyFirstColumn?: boolean
  activeRowIds?: string[]
  onRowHover?: (id: string | null) => void
  // Pour le clavier, prévoir un bouton dans la ligne : son clic remonte jusqu'ici
  onRowClick?: (id: string) => void
  // Ajoute une dernière colonne, toujours fixée à droite
  renderActions?: (row: DataTableRow) => ReactNode
  actionsLabel?: string
  renderDetail?: (row: DataTableRow) => ReactNode
  detailLabel?: (row: DataTableRow) => string
}

export default function DataTable({
  columns,
  rows,
  caption,
  defaultSort,
  firstSortDirection = 'ascending',
  isMultiline = false,
  hasMaxHeight = true,
  stickyFirstColumn,
  activeRowIds,
  onRowHover,
  onRowClick,
  renderActions,
  actionsLabel = 'Actions',
  renderDetail,
  detailLabel = () => 'Afficher le détail',
}: DataTableProps) {
  const [sort, setSort] = useState<DataTableSort | null>(defaultSort ?? null)
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)
  const detailId = useId()
  const hasActionsColumn = Boolean(renderActions || renderDetail)
  const scrollable = hasMaxHeight && rows.length > SCROLL_THRESHOLD
  const cellClassName = (column: DataTableColumn, index: number) =>
    cx(
      column.align === 'right' && 'fr-cell--right',
      stickyFirstColumn && index === 0 && 'fr-cell--fixed'
    )

  const toggleSort = (key: string) =>
    setSort((current) => {
      if (current?.key !== key) return { key, direction: firstSortDirection }
      if (current.direction !== firstSortDirection) return defaultSort ?? null
      const direction = firstSortDirection === 'ascending' ? 'descending' : 'ascending'
      return { key, direction }
    })

  const toggleDetail = (id: string) => setExpandedRowId((current) => (current === id ? null : id))

  const handleRowClick = (event: MouseEvent, id: string) => {
    if (onRowClick) return onRowClick(id)
    if ((event.target as HTMLElement).closest('a, button, input')) return
    toggleDetail(id)
  }
  const isRowClickable = Boolean(onRowClick || renderDetail)

  const sortedRows = sort ? sortRows(rows, sort.key, sort.direction) : rows

  return (
    <div
      className={cx(
        'fr-table fr-table--sm fr-table--no-caption fr-m-0 data-table',
        isMultiline && 'fr-table--multiline'
      )}
    >
      <div className="fr-table__wrapper">
        <div
          className={cx('fr-table__container', scrollable && 'data-table__container--scroll')}
          onMouseLeave={onRowHover ? () => onRowHover(null) : undefined}
        >
          <div className="fr-table__content">
            <table>
              {caption && <caption>{caption}</caption>}
              <thead>
                <tr>
                  {columns.map((column, index) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={cellClassName(column, index)}
                      aria-sort={sort?.key === column.key ? sort.direction : undefined}
                    >
                      <div className={cellContentClassName(column)}>
                        {column.sortable ? (
                          <div
                            className={cx(
                              'fr-cell--sort',
                              column.align === 'right' && 'data-table__sort--right'
                            )}
                          >
                            <span>{column.header ?? column.label}</span>
                            <button
                              type="button"
                              className="fr-btn fr-btn--sm fr-btn--sort"
                              aria-sort={sort?.key === column.key ? sort.direction : undefined}
                              onClick={() => toggleSort(column.key)}
                            >
                              <span className="fr-sr-only">
                                Trier par {column.label.toLowerCase()}
                              </span>
                            </button>
                          </div>
                        ) : (
                          (column.header ?? column.label)
                        )}
                      </div>
                    </th>
                  ))}
                  {hasActionsColumn && (
                    <th
                      scope="col"
                      className="fr-cell--fixed data-table__fixed-end data-table__actions-col"
                    >
                      <span className="fr-sr-only">{actionsLabel}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row) => {
                  const expanded = renderDetail && expandedRowId === row.id
                  return (
                    <Fragment key={row.id}>
                      <tr
                        className={cx(
                          row.emphasis && 'data-table__emphasis',
                          (activeRowIds?.includes(row.id) || expanded) && 'data-table__active',
                          isRowClickable && 'cursor-pointer'
                        )}
                        onMouseEnter={onRowHover ? () => onRowHover(row.id) : undefined}
                        onClick={
                          isRowClickable ? (event) => handleRowClick(event, row.id) : undefined
                        }
                      >
                        {columns.map((column, index) => (
                          <td key={column.key} className={cellClassName(column, index)}>
                            <div className={cellContentClassName(column)}>
                              {index === 0 && row.color ? (
                                <span className="flex items-center gap-2">
                                  <ColorSwatch color={row.color} />
                                  <span>{row.cells[column.key]}</span>
                                </span>
                              ) : (
                                row.cells[column.key]
                              )}
                            </div>
                          </td>
                        ))}
                        {hasActionsColumn && (
                          <td className="fr-cell--fixed fr-cell--right data-table__fixed-end data-table__actions">
                            {renderActions?.(row)}
                            {renderDetail && (
                              <button
                                type="button"
                                className={cx(
                                  'fr-btn fr-btn--tertiary-no-outline fr-btn--sm',
                                  expanded ? 'fr-icon-arrow-up-s-line' : 'fr-icon-arrow-down-s-line'
                                )}
                                aria-expanded={expanded}
                                aria-controls={expanded ? detailId : undefined}
                                onClick={(event) => {
                                  // Déplier le détail ne doit jamais déclencher onRowClick (ouverture ou fermeture du tiroir)
                                  event.stopPropagation()
                                  toggleDetail(row.id)
                                }}
                              >
                                {detailLabel(row)}
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                      {expanded && (
                        <tr id={detailId} className="data-table__detail">
                          <td colSpan={columns.length + 1}>
                            <div className="data-table__detail-content fr-px-3v fr-py-2v">
                              {renderDetail(row)}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

// Le contenu est un bloc de largeur plafonnée : text-align ne suffit pas à l'aligner à droite
function cellContentClassName(column: DataTableColumn) {
  return cx('data-table__cell', column.align === 'right' && 'fr-ml-auto')
}

function sortValue(row: DataTableRow, key: string): string | number {
  const value = row.sortValues?.[key] ?? row.cells[key]
  return typeof value === 'string' || typeof value === 'number' ? value : ''
}

// Les lignes mises en gras (totaux, regroupements) restent en fin de tableau
function sortRows(rows: DataTableRow[], key: string, direction: 'ascending' | 'descending') {
  const factor = direction === 'ascending' ? 1 : -1
  const sorted = rows
    .filter((row) => !row.emphasis)
    .sort((rowA, rowB) => {
      const a = sortValue(rowA, key)
      const b = sortValue(rowB, key)
      const order =
        typeof a === 'number' && typeof b === 'number'
          ? a - b
          : String(a).localeCompare(String(b), 'fr', { numeric: true })
      return order * factor
    })
  return [...sorted, ...rows.filter((row) => row.emphasis)]
}
