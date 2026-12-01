import { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

export type NextStepProps = {
  children: ReactNode
  label?: string
  action?: ReactNode
}

/** Suite à donner, mise en avant : fond bleu clair, barre à gauche, texte en gras. */
export default function NextStep({ children, label = 'Prochaine étape', action }: NextStepProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-3 fr-px-5v fr-py-4v fr-mb-4v"
      style={{
        backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
        boxShadow: `inset 4px 0 0 0 ${fr.colors.decisions.border.active.blueFrance.default}`,
      }}
    >
      <span
        className="fr-icon-arrow-right-circle-fill flex-none"
        style={{ color: fr.colors.decisions.text.actionHigh.blueFrance.default }}
        aria-hidden="true"
      />
      <div className="flex-1" style={{ minWidth: 220 }}>
        <p
          className="fr-text--xs fr-mb-0 uppercase"
          style={{
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: fr.colors.decisions.text.actionHigh.blueFrance.default,
          }}
        >
          {label}
        </p>
        <p
          className="fr-mb-0"
          style={{ fontWeight: 700, color: fr.colors.decisions.text.title.grey.default }}
        >
          {children}
        </p>
      </div>
      {action && <div className="flex-none">{action}</div>}
    </div>
  )
}
