import type { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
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
  const tableClassName = [
    'data-table',
    stickyFirstColumn && 'data-table--sticky-first',
    stickyLastColumn && 'data-table--sticky-last',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={`overflow-x-auto ${scrollable ? 'data-table-container--scroll' : ''}`}
      style={{ border: `1px solid ${fr.colors.decisions.border.plain.grey.default}` }}
      onMouseLeave={onRowHover ? () => onRowHover(null) : undefined}
    >
      <table className={tableClassName}>
        {caption && <caption className="fr-sr-only">{caption}</caption>}
        <colgroup>
          {columns.map((column) => (
            <col key={column.key} style={{ width: column.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={column.align === 'right' ? 'data-table__align-right' : undefined}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={[
                row.emphasis && 'data-table__emphasis',
                activeRowId === row.id && 'data-table__active',
              ]
                .filter(Boolean)
                .join(' ')}
              onMouseEnter={onRowHover ? () => onRowHover(row.id) : undefined}
            >
              {columns.map((column, index) => (
                <td
                  key={column.key}
                  className={column.align === 'right' ? 'data-table__align-right' : undefined}
                >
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
  )
}
