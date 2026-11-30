import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { useIsModalOpen } from '@codegouvfr/react-dsfr/Modal/useIsModalOpen'
import { createContext, useContext, useRef, useState } from 'react'

const removeParcellesModal = createModal({
  id: 'parcelles-workspace-remove-parcelles-modal',
  isOpenedByDefault: false,
})

type RemovalRequest = {
  /** Nom du tiroir : exploitation, PACAGE… */
  groupName: string
  count: number
  /** Précision ajoutée au texte de confirmation. */
  note?: string
  onConfirm: () => void
}

/** Fournit aux boutons des tiroirs la demande de confirmation de `useRemoveParcellesConfirm`. */
export const RemoveParcellesContext = createContext<((request: RemovalRequest) => void) | null>(
  null
)

/*
 * Confirmation du retrait de toutes les parcelles d'un tiroir. À la fermeture, le focus revient
 * sur le bouton déclencheur s'il est encore affiché, le tiroir pouvant disparaître.
 */
export function useRemoveParcellesConfirm() {
  const [pending, setPending] = useState<RemovalRequest | null>(null)
  // Lu dans onConceal, que useIsModalOpen ne met pas à jour entre deux rendus
  const triggerRef = useRef<HTMLElement | null>(null)

  useIsModalOpen(removeParcellesModal, {
    onConceal: () => {
      const trigger = triggerRef.current
      triggerRef.current = null
      setPending(null)
      // Après le retour de focus du DSFR
      setTimeout(() => {
        if (trigger?.isConnected) trigger.focus()
      })
    },
  })

  const request = (removal: RemovalRequest) => {
    triggerRef.current = document.activeElement as HTMLElement | null
    setPending(removal)
    removeParcellesModal.open()
  }

  const count = pending?.count ?? 0
  // À placer dans le portail de l'overlay, sinon la modale passe dessous
  const modal = (
    <removeParcellesModal.Component
      title={pending ? `Retirer les parcelles de « ${pending.groupName} » ?` : ''}
      buttons={[
        { children: 'Annuler', priority: 'secondary', type: 'button' },
        {
          children: count > 1 ? `Retirer les ${count} parcelles` : 'Retirer la parcelle',
          type: 'button',
          onClick: () => pending?.onConfirm(),
        },
      ]}
    >
      {[
        count > 1
          ? `Les ${count} parcelles de ce groupe seront retirées de la sélection.`
          : 'La parcelle de ce groupe sera retirée de la sélection.',
        pending?.note,
      ]
        .filter(Boolean)
        .join(' ')}
    </removeParcellesModal.Component>
  )

  return { request, modal }
}

/* Bouton d'un tiroir qui retire de la sélection toutes ses parcelles, après confirmation. */
export function RemoveAllButton(removal: RemovalRequest) {
  const requestRemoval = useContext(RemoveParcellesContext)
  const { onConfirm } = removal
  return (
    <Button
      priority="tertiary no outline"
      size="small"
      iconId="fr-icon-delete-line"
      title="Retirer toutes les parcelles du groupe"
      // Discret mais destructif : seule l'icône est en rouge
      style={{ color: fr.colors.decisions.text.default.error.default }}
      // Sans confirmation disponible (hors espace de travail), le retrait est direct
      onClick={() => (requestRemoval ? requestRemoval(removal) : onConfirm())}
    />
  )
}
