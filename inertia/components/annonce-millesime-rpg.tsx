import { useEffect, useState } from 'react'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { useIsModalOpen } from '@codegouvfr/react-dsfr/Modal/useIsModalOpen'
import { usePage } from '@inertiajs/react'

const STORAGE_KEY = 'vizeau:annonce-millesime-rpg-vue'

const FIN_ANNONCE = new Date('2027-03-01')

const annonceModal = createModal({
  id: 'annonce-millesime-rpg-modal',
  isOpenedByDefault: false,
})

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

  // Le DSFR ignore isOpenedByDefault après son démarrage, et open() échoue tant qu'il n'est pas prêt
  useEffect(() => {
    let frame = 0
    let attempts = 0
    const tryOpen = () => {
      try {
        annonceModal.open()
      } catch {
        // Environ 3 s : au-delà, le DSFR ne se chargera pas
        if (++attempts < 180) frame = requestAnimationFrame(tryOpen)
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

export default function AnnonceMillesimeRpg() {
  const { rpgDefaultMillesime } = usePage().props
  const [show, setShow] = useState(false)

  useEffect(() => {
    setShow(new Date() < FIN_ANNONCE && !hasSeenAnnonce(rpgDefaultMillesime))
  }, [rpgDefaultMillesime])

  if (!show) return null

  return <AnnonceMillesimeRpgModal millesime={rpgDefaultMillesime} />
}
