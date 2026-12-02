import type { ReactNode } from 'react'
import { cx } from '@codegouvfr/react-dsfr/tools/cx'
import ColorSwatch from '~/ui/ColorSwatch'

import './data-table.css'

const SCROLL_THRESHOLD = 10

export type DataTableColumn = {
  key: string
  label: string
  align?: 'left' | 'right'
  width?: string
}

export type DataTableRow = {
  id: string
  cells: Record<string, ReactNode>
  color?: string
  emphasis?: boolean
}

export type DataTableProps = {
  columns: DataTableColumn[]
  rows: DataTableRow[]
  caption?: string
  stickyFirstColumn?: boolean
  stickyLastColumn?: boolean
  activeRowId?: string | null
  onRowHover?: (id: string | null) => void
}

export default function DataTable({
  columns,
  rows,
  caption,
  stickyFirstColumn,
  stickyLastColumn,
  activeRowId,
  onRowHover,
}: DataTableProps) {
  const scrollable = rows.length > SCROLL_THRESHOLD
  const isFixedEnd = (index: number) => stickyLastColumn && index === columns.length - 1
  const cellClassName = (column: DataTableColumn, index: number) =>
    cx(
      column.align === 'right' && 'fr-cell--right',
      ((stickyFirstColumn && index === 0) || isFixedEnd(index)) && 'fr-cell--fixed',
      isFixedEnd(index) && 'data-table__fixed-end'
    )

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
              </colgroup>
              <thead>
                <tr>
                  {columns.map((column, index) => (
                    <th key={column.key} scope="col" className={cellClassName(column, index)}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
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
                        {index === 0 && row.color ? (
                          <span className="flex items-center gap-2 min-w-0">
                            <ColorSwatch color={row.color} />
                            <span className="truncate">{row.cells[column.key]}</span>
                          </span>
                        ) : (
                          row.cells[column.key]
                        )}
                      </td>
                    ))}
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
