import { fr } from '@codegouvfr/react-dsfr'
import type { CSSProperties } from 'react'

export type NiveauStatut = 'administratif' | 'estimation'
/** « inconnu » ne concerne que le statut administratif ; « indetermine » et « bloque », que l'estimation. */
export type Niveau = 'P1' | 'P2' | 'P3' | 'inconnu' | 'indetermine' | 'bloque'

const { error, pinkTuile, grey } = fr.colors.options

/** Couleurs des niveaux, tirées de la palette DSFR (elles basculent seules en thème sombre). */
const COLORS = {
  P1: {
    base: error._425_625.default,
    text: grey._1000_50.default,
    light: error._950_100.default,
  },
  P2: {
    base: pinkTuile.main556.default,
    text: grey._1000_50.default,
    light: pinkTuile._950_100.default,
  },
  P3: {
    base: pinkTuile._850_200.default,
    text: grey._50_1000.default,
    light: pinkTuile._975_75.default,
  },
}

/** Couleurs d'un niveau ; « bloque » reprend P1. Les niveaux inconnus sont dessinés à part par les appelants. */
export function niveauColors(niveau: Niveau) {
  return COLORS[
    niveau === 'bloque' || niveau === 'inconnu' || niveau === 'indetermine' ? 'P1' : niveau
  ]
}

const { decisions } = fr.colors

/**
 * Couleurs du badge. Statut administratif : fond saturé ; estimation : fond clair et liseré du niveau ;
 * bloqué : fond gris et liseré P1 ; sans niveau : fond par défaut et contour en pointillés,
 * pour rester lisible posé sur un fond foncé (étiquette sélectionnée, par exemple).
 */
function niveauStyle(statut: NiveauStatut, niveau: Niveau): CSSProperties {
  if (niveau === 'inconnu' || niveau === 'indetermine') {
    return {
      background: decisions.background.default.grey.default,
      borderColor: decisions.text.disabled.grey.default,
      color: decisions.text.mention.grey.default,
    }
  }
  const c = niveauColors(niveau)
  if (niveau === 'bloque') {
    return {
      background: decisions.background.contrast.grey.default,
      borderLeftColor: c.base,
      color: decisions.text.default.grey.default,
    }
  }
  return statut === 'administratif'
    ? { background: c.base, color: c.text }
    : { background: c.light, borderLeftColor: c.base, color: decisions.text.default.grey.default }
}

const LABELS: Record<Niveau, string> = {
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
  inconnu: 'Inconnu',
  indetermine: 'P2 – Indéterminé',
  bloque: 'Bloqué',
}

const DESCRIPTIONS: Record<NiveauStatut, Partial<Record<Niveau, string>>> = {
  administratif: {
    P1: 'Non exonéré, prioritaire',
    P2: 'Non exonéré, non prioritaire',
    P3: 'Exonéré',
    inconnu: 'Aucune information administrative',
  },
  estimation: {
    P1: 'Non exonérable, priorisable',
    P2: 'Non exonérable, non priorisable',
    P3: 'Exonérable',
    indetermine: 'Non exonérable par défaut, données insuffisantes',
    bloque: "Prioritaire par arrêté : pas d'estimation affichée pendant six ans",
  },
}

export function getNiveauDescription(statut: NiveauStatut, niveau: Niveau): string {
  return DESCRIPTIONS[statut][niveau] ?? ''
}

export type NiveauBadgeProps = {
  statut: NiveauStatut
  niveau: Niveau
  showDescription?: boolean
  size?: 'sm' | 'md'
}

/**
 * Niveau d'un point de prélèvement. Même forme pour les deux statuts, un liseré à gauche :
 * le statut administratif a un fond saturé, l'estimation Viz'eau un fond clair.
 */
export default function NiveauBadge({
  statut,
  niveau,
  showDescription = false,
  size = 'md',
}: NiveauBadgeProps) {
  const description = getNiveauDescription(statut, niveau)
  const withoutNiveau = niveau === 'inconnu' || niveau === 'indetermine'
  const title = `${statut === 'administratif' ? 'Statut administratif' : "Estimation Viz'eau"} : ${LABELS[niveau]}${description ? ` (${description})` : ''}`

  return (
    <span className="inline-flex flex-col items-start align-middle">
      <span
        className={[
          'inline-flex min-w-[2.3em] items-center justify-center whitespace-nowrap',
          size === 'md' ? 'min-h-6 text-xs leading-6' : 'min-h-5 text-[0.7rem] leading-5',
          withoutNiveau
            ? 'rounded border-2 border-dashed fr-px-1v font-normal'
            : 'rounded-xs border-0 border-l-4 border-solid border-transparent fr-pl-1v fr-pr-2v font-bold',
          withoutNiveau || niveau === 'bloque' ? 'normal-case' : 'uppercase',
        ].join(' ')}
        title={title}
        style={niveauStyle(statut, niveau)}
      >
        {LABELS[niveau]}
      </span>
      {showDescription && description && (
        <span className="text-xs leading-5" style={{ color: decisions.text.mention.grey.default }}>
          {description}
        </span>
      )}
    </span>
  )
}
