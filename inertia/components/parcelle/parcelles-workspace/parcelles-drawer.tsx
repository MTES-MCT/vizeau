import { fr } from '@codegouvfr/react-dsfr'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import Button from '@codegouvfr/react-dsfr/Button'
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type ReactNode,
  type SetStateAction,
} from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'

import CulturesRepartition from '~/components/parcelle/parcelles-workspace/cultures-repartition'
import { plural } from '~/components/parcelle/parcelles-workspace/selection'
import type { StackedProgressBarSegment } from '~/ui/StackedProgressBar'

/** Parcelles ciblées sur la carte par le tiroir `owner`, le seul à pouvoir les retirer. */
export type DrawerHighlight = {
  owner: string
  rpgIds: string[]
  /** Description du groupe ciblé, affichée au-dessus de la carte. */
  label: string
}

/** Fournit aux tiroirs de quoi mettre leurs parcelles en avant sur la carte, un seul à la fois. */
export const DrawerHighlightContext = createContext<{
  /** Tiroir dont les parcelles sont mises en avant. */
  activeOwner: string | null
  setHighlight: Dispatch<SetStateAction<DrawerHighlight | null>>
  /** Cadre la carte sur les parcelles. */
  fitParcelles: (parcelles: SelectedParcelle[]) => void
} | null>(null)

type ParcellesDrawerProps = {
  title: string
  /** Explication du groupe, dans une infobulle à côté du titre. */
  hint?: string
  /** Ligne de résumé sous le titre : nombre de parcelles, surface… */
  summary: string
  /** Parcelles ajoutées dans le brouillon. */
  newCount?: number
  culturesSegments?: StackedProgressBarSegment[]
  /** `removed` : tiroir des parcelles retirées, en rouge. */
  variant?: 'default' | 'removed'
  /** Change à chaque demande d'ouvrir le tiroir et d'y amener le focus, depuis la fiche. */
  focusRequest?: number
  /**
   * Appelé une fois le focus amené : le parent retire la demande, sans quoi le tiroir le
   * reprendrait à chaque remontage (filtre, recherche de PACAGE…).
   */
  onFocusRequestHandled?: () => void
  /** Parcelles que le bouton de l'en-tête cible sur la carte. */
  highlightParcelles?: SelectedParcelle[]
  /** Description du groupe ciblé, au-dessus de la carte : à défaut, d'après le titre. */
  highlightLabel?: string
  /** Boutons d'action du groupe, au-dessus de la liste qui défile. */
  actions?: ReactNode
  /** Action discrète affichée à droite du titre, hors du bouton qui ouvre le tiroir. */
  headerAction?: ReactNode
  children: ReactNode
}

/* Tiroir d'un groupe de parcelles : en-tête résumé avec la répartition des cultures, puis la liste. */
export default function ParcellesDrawer({
  title,
  hint,
  summary,
  newCount = 0,
  culturesSegments = [],
  variant = 'default',
  focusRequest,
  onFocusRequestHandled,
  highlightParcelles,
  highlightLabel,
  actions,
  headerAction,
  children,
}: ParcellesDrawerProps) {
  const highlight = useDrawerHighlight(
    highlightParcelles,
    highlightLabel ?? `Parcelles « ${title} »`
  )
  // Fermé par défaut : la liste des exploitations reste lisible au fil des ajouts
  const [isOpen, setIsOpen] = useState(focusRequest !== undefined)
  const headerRef = useRef<HTMLButtonElement>(null)

  const sectionRef = useRef<HTMLElement>(null)
  // Demandes de défilement, traitées une fois le tiroir ouvert : un compteur, pour que chaque
  // demande change l'état, même deux demandes de même numéro
  const [scrollRequest, setScrollRequest] = useState(0)

  // Le focus suit le tiroir demandé, et la liste défile jusqu'à lui
  useEffect(() => {
    if (focusRequest === undefined) return
    setIsOpen(true)
    setScrollRequest((count) => count + 1)
    // Sans défilement immédiat : il viendrait contrarier l'animation
    headerRef.current?.focus({ preventScroll: true })
    onFocusRequestHandled?.()
    // Seule une nouvelle demande compte, pas un nouveau rappel
  }, [focusRequest])

  // Le haut du tiroir remonte en haut du panneau, sa liste dessous. Après l'ouverture : le contenu
  // ajouté permet de remonter même le dernier tiroir.
  useEffect(() => {
    if (scrollRequest > 0 && sectionRef.current) scrollToTop(sectionRef.current)
  }, [scrollRequest])
  const contentId = useId()
  const summaryId = useId()
  // L'autre bouton de l'en-tête (l'action) n'ouvre pas le tiroir
  const toggle = (event: MouseEvent<HTMLDivElement>) => {
    const clickedButton = (event.target as HTMLElement).closest('button')
    if (clickedButton && clickedButton !== headerRef.current) return
    setIsOpen((open) => !open)
  }
  const mentionColor = fr.colors.decisions.text.mention.grey.default

  const borderColor = fr.colors.decisions.border.default.grey.default
  const isRemoved = variant === 'removed'

  return (
    <section ref={sectionRef} style={{ border: `1px solid ${borderColor}` }}>
      <div
        style={{
          backgroundColor: isOpen ? fr.colors.decisions.background.alt.grey.default : undefined,
          borderBottom: isOpen ? `1px solid ${borderColor}` : undefined,
        }}
      >
        {/*
         * Tout l'en-tête ouvre le tiroir : le clic sur le titre, seul bouton (pour le clavier),
         * remonte jusqu'ici. L'action, elle-même un bouton, est ignorée.
         */}
        <div
          // Sous le résumé, la barre des cultures suit de près : elle fait partie de l'en-tête
          className={`flex items-start gap-2 fr-px-3v fr-pt-3v ${culturesSegments.length > 0 ? 'fr-pb-1v' : 'fr-pb-3v'} cursor-pointer`}
          onClick={toggle}
        >
          <span className="flex flex-col flex-1 min-w-0">
            <span className="flex items-center gap-1">
              <button
                ref={headerRef}
                type="button"
                className="fr-text--md fr-text--bold fr-mb-0 text-left cursor-pointer"
                style={{
                  color: isRemoved ? fr.colors.decisions.text.default.error.default : undefined,
                }}
                aria-expanded={isOpen}
                aria-controls={contentId}
                aria-describedby={summaryId}
              >
                {title}
              </button>
              {/*
               * Infobulle au survol, comme dans le reste de l'application, et au focus : l'icône
               * par défaut du DSFR ne le prend pas. Lue telle quelle par un lecteur d'écran, elle
               * n'ouvre pas le tiroir au clic.
               */}
              {hint && (
                <Tooltip kind="hover" title={hint}>
                  <span
                    tabIndex={0}
                    role="img"
                    aria-label={hint}
                    className="fr-icon--sm fr-icon-question-line"
                    style={{ color: fr.colors.decisions.text.actionHigh.blueFrance.default }}
                    onClick={(event) => event.stopPropagation()}
                  />
                </Tooltip>
              )}
            </span>
            <span id={summaryId} className="fr-text--xs fr-mb-0" style={{ color: mentionColor }}>
              {summary}
            </span>
            {newCount > 0 && (
              <span
                className="fr-text--xs fr-text--bold fr-mb-0 flex items-center gap-1"
                style={{ color: fr.colors.decisions.text.default.success.default }}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: fr.colors.decisions.text.default.success.default }}
                  aria-hidden="true"
                />
                {plural(newCount, 'ajout')}
              </span>
            )}
          </span>
          {/* À droite, comme « Détails » : c'est lui qui montre la liste des parcelles */}
          <span
            className={`${isOpen ? 'fr-icon-arrow-down-s-line' : 'fr-icon-arrow-right-s-line'} shrink-0`}
            style={{
              color: isRemoved
                ? fr.colors.decisions.text.default.error.default
                : fr.colors.decisions.text.actionHigh.blueFrance.default,
            }}
            aria-hidden="true"
          />
          {(highlight.isAvailable || headerAction) && (
            <span className="flex fr-my-n1v">
              {highlight.isAvailable && (
                <Button
                  priority="tertiary no outline"
                  size="small"
                  iconId={highlight.isActive ? 'fr-icon-focus-3-fill' : 'fr-icon-focus-3-line'}
                  title={highlight.isActive ? 'Ne plus cibler sur la carte' : 'Cibler sur la carte'}
                  aria-pressed={highlight.isActive}
                  onClick={highlight.toggle}
                />
              )}
              {headerAction}
            </span>
          )}
        </div>
        {culturesSegments.length > 0 && (
          <div className="fr-px-3v fr-pb-3v">
            <CulturesRepartition segments={culturesSegments} size="sm" />
          </div>
        )}
      </div>

      <div id={contentId} hidden={!isOpen}>
        {actions && <div className="flex flex-col fr-px-3v fr-pt-3v fr-pb-1v">{actions}</div>}
        {/* Seule la liste défile : les actions restent au-dessus, même pour un long groupe */}
        <div className={`max-h-96 overflow-y-auto ${actions ? 'fr-px-3v fr-pb-3v' : 'fr-p-3v'}`}>
          {children}
        </div>
      </div>
    </section>
  )
}

/**
 * Ciblage sur la carte des parcelles du tiroir, basculé par le bouton de l'en-tête. Un seul tiroir
 * à la fois : en cibler un autre éteint celui-ci.
 */
function useDrawerHighlight(parcelles: SelectedParcelle[] | undefined, label: string) {
  const controls = useContext(DrawerHighlightContext)
  const owner = useId()
  const isActive = controls?.activeOwner === owner
  // Les parcelles changent de référence à chaque rendu du parent : seul leur contenu compte
  const idsKey = parcelles?.map((parcelle) => parcelle.rpgId).join(',') ?? ''
  const setHighlight = controls?.setHighlight
  const clear = () => setHighlight?.((current) => (current?.owner === owner ? null : current))

  // Suit le contenu du tiroir (filtre, retrait…), et s'éteint s'il se vide
  useEffect(() => {
    if (!setHighlight || !isActive) return
    setHighlight((current) => {
      if (current?.owner !== owner) return current
      if (idsKey === '') return null
      return current.rpgIds.join(',') === idsKey && current.label === label
        ? current
        : { owner, rpgIds: idsKey.split(','), label }
    })
  }, [setHighlight, isActive, owner, idsKey, label])

  // Un tiroir qui disparaît (regroupement changé, PACAGE retiré…) emporte sa mise en avant
  useEffect(
    () => () => setHighlight?.((current) => (current?.owner === owner ? null : current)),
    [setHighlight, owner]
  )

  const toggle = () => {
    if (!controls || !parcelles) return
    if (isActive) return clear()
    controls.setHighlight({ owner, rpgIds: idsKey.split(','), label })
    controls.fitParcelles(parcelles)
  }

  return { isAvailable: Boolean(controls) && idsKey !== '', isActive, toggle }
}

/** Durée de l'animation de défilement vers un tiroir, en millisecondes. */
const SCROLL_DURATION_MS = 400

/**
 * Fait défiler le panneau qui contient l'élément jusqu'à amener celui-ci en haut, sous la marge
 * intérieure du panneau. Contrairement à `scrollIntoView`, la page ne défile pas, ce qui compte
 * quand l'espace de travail est intégré à une page. L'animation est faite ici : le défilement
 * `smooth` natif n'est qu'une indication, que certains navigateurs ignorent selon leurs réglages.
 */
function scrollToTop(element: HTMLElement) {
  let container = element.parentElement
  while (container && !/(auto|scroll)/.test(getComputedStyle(container).overflowY)) {
    container = container.parentElement
  }
  if (!container) return
  const scroller = container
  const paddingTop = Number.parseFloat(getComputedStyle(scroller).paddingTop) || 0
  const start = scroller.scrollTop
  const maxTop = scroller.scrollHeight - scroller.clientHeight
  const target = Math.min(
    maxTop,
    Math.max(
      0,
      element.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        start -
        paddingTop
    )
  )
  // Sans animation pour qui a demandé à réduire les mouvements
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scroller.scrollTop = target
    return
  }
  const startTime = performance.now()
  const step = (now: number) => {
    const progress = Math.min(1, (now - startTime) / SCROLL_DURATION_MS)
    // Départ rapide, arrivée en douceur
    const eased = 1 - (1 - progress) ** 3
    scroller.scrollTop = start + (target - start) * eased
    if (progress < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
