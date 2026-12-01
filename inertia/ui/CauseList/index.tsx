import { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

export type CauseItem = {
  id: string
  label: string
  /** Affiché à côté du libellé, typiquement un `Badge` DSFR `small` */
  badge?: ReactNode
  meta?: ReactNode
  variant?: 'default' | 'highlighted'
  onSelect?: () => void
  children?: CauseItem[]
  details?: { summary: string; content: ReactNode }
}

export type CauseListProps = {
  items: CauseItem[]
}

function CauseName({ item }: { item: CauseItem }) {
  const style = { fontWeight: 700, color: fr.colors.decisions.text.default.grey.default }
  return item.onSelect ? (
    <button
      type="button"
      onClick={item.onSelect}
      className="text-left hover:underline cursor-pointer fr-text--sm fr-mb-0"
      style={style}
    >
      {item.label}
    </button>
  ) : (
    <span style={style}>{item.label}</span>
  )
}

function CauseContent({ item }: { item: CauseItem }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <CauseName item={item} />
        {item.badge}
      </div>
      {item.meta && (
        <div
          className="fr-text--sm fr-mb-0 fr-mt-1v"
          style={{ color: fr.colors.decisions.text.mention.grey.default, lineHeight: 1.6 }}
        >
          {item.meta}
        </div>
      )}
    </>
  )
}

/**
 * Causes d'un niveau, une par bloc : espacées plutôt que séparées par des filets.
 * Une famille et ses substances forment un seul bloc.
 */
export default function CauseList({ items }: CauseListProps) {
  return (
    <ul className="flex flex-col gap-2 fr-p-0 fr-mb-5v" style={{ listStyle: 'none' }}>
      {items.map((item) => (
        <li
          key={item.id}
          className="fr-px-4v fr-py-3v"
          style={{
            listStyle: 'none',
            backgroundColor:
              item.variant === 'highlighted'
                ? fr.colors.decisions.background.alt.blueFrance.default
                : fr.colors.decisions.background.alt.grey.default,
          }}
        >
          <CauseContent item={item} />
          {item.children && item.children.length > 0 && (
            <ul
              className="flex flex-col gap-2 fr-mt-2v fr-mb-0 fr-pl-4v"
              style={{ listStyle: 'none' }}
            >
              {item.children.map((child) => (
                <li key={child.id} style={{ listStyle: 'none' }}>
                  <CauseContent item={child} />
                </li>
              ))}
            </ul>
          )}
          {item.details && (
            <details className="fr-text--sm fr-mt-2v fr-mb-0">
              <summary
                className="cursor-pointer"
                style={{ color: fr.colors.decisions.text.actionHigh.blueFrance.default }}
              >
                {item.details.summary}
              </summary>
              <div className="fr-mt-1v">{item.details.content}</div>
            </details>
          )}
        </li>
      ))}
    </ul>
  )
}
