import { fr } from '@codegouvfr/react-dsfr'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'

import CulturesRepartition from '~/components/parcelle/parcelles-workspace/cultures-repartition'
import { plural } from '~/components/parcelle/parcelles-workspace/selection'
import type { StackedProgressBarSegment } from '~/ui/StackedProgressBar'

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
  actions,
  headerAction,
  children,
}: ParcellesDrawerProps) {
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
          {headerAction && <span className="fr-my-n1v">{headerAction}</span>}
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
