import { useState, type ReactNode } from 'react'
import { cx } from '@codegouvfr/react-dsfr/tools/cx'
import ColorSwatch from '~/ui/ColorSwatch'

import './data-table.css'

const SCROLL_THRESHOLD = 10

export type DataTableColumn = {
  key: string
  label: string
  align?: 'left' | 'right'
  width?: string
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

export type DataTableSort = { key: string; direction: 'ascending' | 'descending' }

export type DataTableProps = {
  columns: DataTableColumn[]
  rows: DataTableRow[]
  caption?: string
  defaultSort?: DataTableSort
  stickyFirstColumn?: boolean
  stickyLastColumn?: boolean
  activeRowId?: string | null
  onRowHover?: (id: string | null) => void
  // Ajoute une dernière colonne, toujours fixée à droite
  renderActions?: (row: DataTableRow) => ReactNode
  actionsLabel?: string
}

export default function DataTable({
  columns,
  rows,
  caption,
  defaultSort,
  stickyFirstColumn,
  stickyLastColumn,
  activeRowId,
  onRowHover,
  renderActions,
  actionsLabel = 'Actions',
}: DataTableProps) {
  const [sort, setSort] = useState<DataTableSort | null>(defaultSort ?? null)
  const scrollable = rows.length > SCROLL_THRESHOLD
  const isFixedEnd = (index: number) =>
    !renderActions && stickyLastColumn && index === columns.length - 1
  const cellClassName = (column: DataTableColumn, index: number) =>
    cx(
      column.align === 'right' && 'fr-cell--right',
      ((stickyFirstColumn && index === 0) || isFixedEnd(index)) && 'fr-cell--fixed',
      isFixedEnd(index) && 'data-table__fixed-end'
    )

  const toggleSort = (key: string) =>
    setSort((current) => {
      if (current?.key !== key) return { key, direction: 'ascending' }
      return current.direction === 'ascending' ? { key, direction: 'descending' } : null
    })

  const sortedRows = sort ? sortRows(rows, sort.key, sort.direction) : rows

  return (
    <div className="fr-table fr-table--sm fr-table--no-caption fr-m-0 data-table">
      <div className="fr-table__wrapper">
        <div
          className={cx('fr-table__container', scrollable && 'data-table__container--scroll')}
          onMouseLeave={onRowHover ? () => onRowHover(null) : undefined}
        >
          <div className="fr-table__content">
            <table>
              {caption && <caption>{caption}</caption>}
              <colgroup>
                {columns.map((column) => (
                  <col key={column.key} style={{ width: column.width }} />
                ))}
                {renderActions && <col className="data-table__actions-col" />}
              </colgroup>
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
                            <span>{column.label}</span>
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
                          column.label
                        )}
                      </div>
                    </th>
                  ))}
                  {renderActions && (
                    <th scope="col" className="fr-cell--fixed data-table__fixed-end">
                      <span className="fr-sr-only">{actionsLabel}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row) => (
                  <tr
                    key={row.id}
                    className={cx(
                      row.emphasis && 'data-table__emphasis',
                      activeRowId === row.id && 'data-table__active'
                    )}
                    onMouseEnter={onRowHover ? () => onRowHover(row.id) : undefined}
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
                    {renderActions && (
                      <td className="fr-cell--fixed fr-cell--right data-table__fixed-end data-table__actions">
                        {renderActions(row)}
                      </td>
                    )}
                  </tr>
                ))}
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
