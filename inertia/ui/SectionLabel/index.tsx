import { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

export type SectionLabelProps = {
  children: ReactNode
  as?: 'p' | 'h3' | 'h4' | 'h5'
}

/** Petit intitulé en capitales grises, pour nommer une partie d'un bloc sans filet de séparation. */
export default function SectionLabel({ children, as: Tag = 'p' }: SectionLabelProps) {
  return (
    <Tag
      className="fr-text--xs fr-mb-2v uppercase"
      style={{
        fontWeight: 700,
        letterSpacing: '0.04em',
        color: fr.colors.decisions.text.mention.grey.default,
      }}
    >
      {children}
    </Tag>
  )
}
