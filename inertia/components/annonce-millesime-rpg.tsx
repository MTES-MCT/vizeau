import { useEffect, useState } from 'react'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { useIsModalOpen } from '@codegouvfr/react-dsfr/Modal/useIsModalOpen'
import { usePage } from '@inertiajs/react'

const STORAGE_KEY = 'vizeau:annonce-millesime-rpg-vue'

// Au-delà, le millésime n'est plus une nouveauté. À repousser en même temps que RPG_DEFAULT_MILLESIME
const FIN_ANNONCE = new Date('2027-03-01')

const annonceModal = createModal({
  id: 'annonce-millesime-rpg-modal',
  isOpenedByDefault: false,
})

// localStorage peut être indisponible (navigation privée, stockage bloqué) : on n'annonce rien
function hasSeenAnnonce(millesime: string): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === millesime
  } catch {
    return true
  }
}

function markAnnonceSeen(millesime: string) {
  try {
    localStorage.setItem(STORAGE_KEY, millesime)
  } catch {}
}

function AnnonceMillesimeRpgModal({ millesime }: { millesime: string }) {
  useIsModalOpen(annonceModal, {
    onConceal: () => markAnnonceSeen(millesime),
  })

  // Montée après le chargement, la modale n'est pas ouverte par isOpenedByDefault : le DSFR ne lit
  // cet attribut qu'à son démarrage. open() échoue tant qu'il ne l'a pas prise en charge
  useEffect(() => {
    let frame = 0
    const tryOpen = () => {
      try {
        annonceModal.open()
      } catch {
        frame = requestAnimationFrame(tryOpen)
      }
    }
    tryOpen()
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <annonceModal.Component
      title={`Les parcelles agricoles passent au RPG ${millesime}`}
      iconId="fr-icon-information-line"
      buttons={[{ children: 'J’ai compris', doClosesModal: true }]}
      size="large"
    >
      <p>
        Les cartes affichent désormais par défaut les parcelles du Registre parcellaire graphique
        (RPG) {millesime}.
      </p>
      <p className="fr-mb-0">
        Les millésimes précédents restent consultables depuis le sélecteur de millésime des cartes.
      </p>
    </annonceModal.Component>
  )
}

/**
 * Annonce le changement de millésime du RPG affiché par défaut, une seule fois par navigateur
 * et jusqu'à FIN_ANNONCE.
 */
export default function AnnonceMillesimeRpg() {
  const { rpgDefaultMillesime } = usePage().props
  const [show, setShow] = useState(false)

  // Lu après le montage : le serveur (SSR) n'a pas accès au localStorage
  useEffect(() => {
    setShow(new Date() < FIN_ANNONCE && !hasSeenAnnonce(rpgDefaultMillesime))
  }, [rpgDefaultMillesime])

  if (!show) return null

  return <AnnonceMillesimeRpgModal millesime={rpgDefaultMillesime} />
}
