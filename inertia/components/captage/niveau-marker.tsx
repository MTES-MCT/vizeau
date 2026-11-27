import { fr } from '@codegouvfr/react-dsfr'
import { niveauColors, type Niveau, type NiveauStatut } from './niveau-badge'

const LABELS: Record<Niveau, string> = {
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
  inconnu: '?',
  indetermine: 'P2',
  // Dessiné par un cadenas : « Bloqué » ne tient pas dans le marqueur
  bloque: '',
}

export type NiveauMarkerProps = {
  statut: NiveauStatut
  niveau: Niveau
  size?: number
  isSelected?: boolean
  title?: string
}

/**
 * Marqueur d'un point sur la carte et dans sa légende : même dessin que NiveauBadge.
 * Les couleurs sont des variables CSS : pour une couche MapLibre, rendre le SVG en image
 * après avoir résolu les variables.
 */
export default function NiveauMarker({
  statut,
  niveau,
  size = 18,
  isSelected = false,
  title,
}: NiveauMarkerProps) {
  const label = LABELS[niveau]
  const isBloque = niveau === 'bloque'
  const w = isBloque || label.length > 1 ? 22 : 18
  const h = 18
  const pad = isSelected ? 3 : 1
  const vw = w + pad * 2
  const vh = h + pad * 2
  const withoutNiveau = niveau === 'inconnu' || niveau === 'indetermine'
  const filled = statut === 'administratif' && !withoutNiveau && !isBloque
  const c = niveauColors(niveau)
  const textColor = fr.colors.decisions.text.default.grey.default

  return (
    <svg
      width={(size * vw) / vh}
      height={size}
      viewBox={`${-pad} ${-pad} ${vw} ${vh}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {isSelected && (
        <rect
          x={-2}
          y={-2}
          width={w + 4}
          height={h + 4}
          rx={3}
          fill="none"
          stroke={textColor}
          strokeWidth={2}
        />
      )}
      {withoutNiveau ? (
        <>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={3}
            fill={fr.colors.decisions.background.default.grey.default}
            stroke={fr.colors.decisions.text.disabled.grey.default}
            strokeWidth={1.6}
            strokeDasharray="3 2"
          />
          <text
            x={w / 2}
            y={h / 2 + 3.8}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill={fr.colors.decisions.text.mention.grey.default}
          >
            {label}
          </text>
        </>
      ) : (
        <>
          <rect
            x={0.5}
            y={0.5}
            width={w - 1}
            height={h - 1}
            rx={2}
            fill={
              filled
                ? c.base
                : isBloque
                  ? fr.colors.decisions.background.contrast.grey.default
                  : c.light
            }
            stroke={filled ? fr.colors.decisions.background.default.grey.default : c.base}
            strokeWidth={filled ? 1.2 : 0.8}
          />
          {!filled && <rect x={0.5} y={0.5} width={4} height={h - 1} fill={c.base} />}
          {isBloque ? (
            // Cadenas centré dans la partie à droite du liseré
            <g fill={textColor} stroke={textColor}>
              <path
                d="M10.8 8.5V6.8a2.2 2.2 0 0 1 4.4 0v1.7"
                fill="none"
                strokeWidth={1.4}
                strokeLinecap="round"
              />
              <rect x={9.5} y={8.5} width={7} height={5.5} rx={1} stroke="none" />
            </g>
          ) : (
            <text
              x={w / 2 + 2}
              y={h / 2 + 3.8}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={700}
              fill={filled ? c.text : textColor}
            >
              {label}
            </text>
          )}
        </>
      )}
    </svg>
  )
}
