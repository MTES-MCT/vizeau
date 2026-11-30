import { useEffect, useMemo, useRef, useState } from 'react'

import type {
  AacEmprise,
  ParcellesSelectionMapHandle,
  SelectedParcelle,
} from '~/components/map/parcelles-selection-map'
import type { BaseMapId } from '~/components/map/styles/base_maps'
import AddInstructions, {
  getMethods,
  MethodValue,
} from '~/components/parcelle/parcelles-workspace/add-instructions'
import ExploitationsMethod from '~/components/parcelle/parcelles-workspace/exploitations-method'
import { usePacageSearchAvailable } from '~/components/parcelle/parcelles-workspace/pacage_search'
import PacageMethod from '~/components/parcelle/parcelles-workspace/pacage-method'
import ParcelleFiche from '~/components/parcelle/parcelles-workspace/parcelle-fiche'
import PanelTabs, { PanelTab } from '~/components/parcelle/parcelles-workspace/panel-tabs'
import type { ParcellesSelection } from '~/components/parcelle/parcelles-workspace/selection'
import { useRemoveExploitationConfirm } from '~/components/parcelle/parcelles-workspace/remove-exploitation-modal'
import {
  RemoveParcellesContext,
  useRemoveParcellesConfirm,
} from '~/components/parcelle/parcelles-workspace/remove-parcelles-modal'
import SelectionPanel, {
  type GroupBy,
} from '~/components/parcelle/parcelles-workspace/selection-panel'
import {
  useDefaultLayers,
  WorkspaceLayers,
} from '~/components/parcelle/parcelles-workspace/use_default_layers'
import {
  useExploitationsDraft,
  type WorkspaceExploitations,
} from '~/components/parcelle/parcelles-workspace/use_exploitations_draft'
import {
  type AddedPacage,
  usePacagesDraft,
} from '~/components/parcelle/parcelles-workspace/use_pacages_draft'
import { useSelectionPacages } from '~/components/parcelle/parcelles-workspace/use_selection_pacages'
import { useZoneExploitations } from '~/components/parcelle/parcelles-workspace/use_zone_exploitations'
import { useParcellesDraft } from '~/components/parcelle/parcelles-workspace/use_parcelles_draft'
import WorkspaceFooter, {
  discardModal,
} from '~/components/parcelle/parcelles-workspace/workspace-footer'
import WorkspaceMap from '~/components/parcelle/parcelles-workspace/workspace-map'
import { showFlashToasts } from '~/functions/flash_messages'
import { pluralize } from '~/functions/string'
import type { MapFocusContext } from '~/functions/map_focus'
import WorkspaceLayout from '~/ui/layouts/WorkspaceLayout'
import MethodTabs from '~/ui/MethodTabs'

export type { ParcellesSelection, WorkspaceExploitations }

const METHOD_GROUP_BY: Partial<Record<MethodValue, GroupBy>> = {
  carte: 'toutes',
  exploitations: 'exploitations',
  pacage: 'pacage',
}

export type ParcellesWorkspaceProps = {
  variant: 'overlay' | 'inline'
  isOpen: boolean
  title: string
  /** Titre de la liste des parcelles sélectionnées, par exemple « Parcelles du projet ». */
  selectionTitle: string
  initialSelection: ParcellesSelection
  /**
   * Sélection enregistrée, référence des parcelles nouvelles et retirées quand elle diffère de
   * la sélection à l'ouverture (formulaire pas encore enregistré). À défaut, `initialSelection`.
   */
  savedSelection?: ParcellesSelection
  defaultMillesime: string
  aacs: AacEmprise[]
  /** Contexte de l'écran appelant : choisit la vue à l'ouverture et les AAC mises en valeur. */
  mapFocus?: MapFocusContext
  pmtilesUrl: string
  /** Couches fournies par l'écran appelant pour partager ses réglages, à défaut propres à l'éditeur. */
  layers?: WorkspaceLayers
  baseMap?: BaseMapId
  onBaseMapChange?: (baseMap: BaseMapId) => void
  unavailableRpgIds?: Record<string, string[]>
  onMillesimeChange?: (millesime: string) => void
  isMillesimeLoading?: boolean
  /** Exploitations dont on peut ajouter les parcelles d'un bloc, avec la méthode « Exploitations ». */
  exploitations?: WorkspaceExploitations
  submitLabel: string
  isSubmitting?: boolean
  /**
   * Ferme l'éditeur et confirme la mise à jour dès la validation. Par défaut en overlay, où la
   * sélection est simplement rendue à l'écran appelant. À désactiver quand celui-ci enregistre
   * côté serveur : il ferme alors l'éditeur une fois l'enregistrement terminé.
   */
  closeOnSubmit?: boolean
  /**
   * Reçoit toute la sélection, la liste des millésimes modifiés et, si des exploitations sont
   * fournies, les exploitations ajoutées par millésime.
   */
  onSubmit: (
    selection: ParcellesSelection,
    changedMillesimes: string[],
    addedExploitationIds: Record<string, string[]>
  ) => void
  onClose: () => void
}

export default function ParcellesWorkspace(props: ParcellesWorkspaceProps) {
  const { variant, isOpen, title, initialSelection, defaultMillesime } = props
  const { unavailableRpgIds, submitLabel, selectionTitle, onClose } = props
  const mapRef = useRef<ParcellesSelectionMapHandle>(null)
  const [millesime, setMillesime] = useState(defaultMillesime)
  const [method, setMethod] = useState<MethodValue>('carte')
  const [panelTab, setPanelTab] = useState<PanelTab>('selection')
  const [groupBy, setGroupBy] = useState<GroupBy>('toutes')
  const draft = useParcellesDraft(initialSelection, millesime, props.savedSelection)
  const exploitations = useExploitationsDraft(props.exploitations, millesime, draft)
  const isPacageSearchAvailable = usePacageSearchAvailable()
  const pacages = usePacagesDraft(millesime, draft, unavailableRpgIds?.[millesime])
  // Pour nommer les exploitations hors projet, chargées à l'affichage de la sélection
  const zoneExploitations = useZoneExploitations(
    millesime,
    exploitations.isEnabled && panelTab === 'selection'
  )
  // Cherchés seulement quand la sélection est affichée par PACAGE
  const selectionPacages = useSelectionPacages(
    millesime,
    draft.selectedParcelles,
    isPacageSearchAvailable && panelTab === 'selection' && groupBy === 'pacage'
  )
  // Parcelle dont la fiche est ouverte dans le panneau d'ajout
  const [ficheParcelle, setFicheParcelle] = useState<SelectedParcelle | null>(null)
  const selectedIds = useMemo(() => new Set(draft.selectedParcelleIds), [draft.selectedParcelleIds])
  // Recherche du PACAGE de la parcelle ouverte
  const ficheLookup = pacages.lookup?.rpgId === ficheParcelle?.rpgId ? pacages.lookup : null
  const unavailableIds = useMemo(
    () => new Set(unavailableRpgIds?.[millesime] ?? []),
    [unavailableRpgIds, millesime]
  )
  const pickerContainerRef = useRef<HTMLDivElement>(null)
  const removeParcellesConfirm = useRemoveParcellesConfirm()
  const removeExploitation = useRemoveExploitationConfirm({
    getSelectedCount: exploitations.getSelectedCount,
    onRemove: exploitations.remove,
    // Le champ d'ajout reprend le focus, le bouton de retrait ayant disparu
    onRemoved: () =>
      pickerContainerRef.current?.querySelector<HTMLInputElement>('[role="combobox"]')?.focus(),
  })
  const defaultLayers = useDefaultLayers()
  const layers = props.layers ?? defaultLayers

  const openFiche = (parcelle: SelectedParcelle) => {
    setFicheParcelle(parcelle)
    if (isPacageSearchAvailable) pacages.lookupParcelle(parcelle)
  }

  const closeFiche = () => {
    setFicheParcelle(null)
    pacages.closeLookup()
  }

  // Réinitialisée à l'ouverture seulement, pas à chaque rendu du parent
  useEffect(() => {
    if (!isOpen) return
    draft.resetDraft()
    exploitations.reset()
    pacages.reset()
    closeFiche()
    setMillesime(defaultMillesime)
  }, [isOpen])

  const handleMillesimeChange = (newMillesime: string) => {
    // Les identifiants des parcelles changent d'un millésime à l'autre
    closeFiche()
    setMillesime(newMillesime)
    props.onMillesimeChange?.(newMillesime)
  }

  // Le panneau de droite montre la sélection rangée selon la méthode d'ajout choisie
  const handleMethodChange = (newMethod: MethodValue) => {
    setMethod(newMethod)
    closeFiche()
    const methodGroupBy = METHOD_GROUP_BY[newMethod]
    if (methodGroupBy) {
      setPanelTab('selection')
      setGroupBy(methodGroupBy)
    }
  }

  // Une parcelle cliquée sur la carte est ajoutée et sa fiche s'ouvre. Déjà sélectionnée, elle
  // le reste : on la retire explicitement, depuis la fiche ou la liste.
  const handleParcelleClick = (parcelle: SelectedParcelle) => {
    if (!selectedIds.has(parcelle.rpgId)) draft.addParcelles([parcelle])
    openFiche(parcelle)
  }

  // Le PACAGE ajouté depuis la fiche se retrouve dans son tiroir, à droite
  const addPacageFromFiche = (group: AddedPacage) => {
    pacages.addMissing(group)
    setPanelTab('selection')
    setGroupBy('pacage')
  }

  // Tiroir vidé d'un coup depuis le panneau de droite
  const removeParcelles = (parcelles: SelectedParcelle[]) => {
    draft.removeParcelles(new Set(parcelles.map(({ rpgId }) => rpgId)))
    showFlashToasts({
      success: {
        message: pluralize(parcelles.length, 'parcelle retirée', 'parcelles retirées'),
      },
    })
  }

  // Une parcelle d'une liste : la carte la montre et sa fiche s'ouvre
  const showParcelle = (parcelle: SelectedParcelle) => {
    mapRef.current?.focusParcelle(parcelle)
    openFiche(parcelle)
  }

  const requestClose = () => {
    if (draft.changes.length > 0) {
      discardModal.open()
    } else {
      onClose()
    }
  }

  const handleSubmit = () => {
    props.onSubmit(
      draft.selection,
      draft.changes.map((change) => change.millesime),
      exploitations.addedIds
    )
    if (props.closeOnSubmit ?? variant === 'overlay') {
      showFlashToasts({ success: { message: 'Les parcelles ont été mises à jour.' } })
      onClose()
    }
  }

  return (
    <WorkspaceLayout
      variant={variant}
      isOpen={isOpen}
      title={title}
      subtitle={`Les changements sont appliqués avec « ${submitLabel} ».`}
      onClose={requestClose}
      left={{
        title: 'Ajouter des parcelles',
        toolbar: (
          <MethodTabs
            methods={getMethods(exploitations.isEnabled, isPacageSearchAvailable)}
            value={method}
            onChange={handleMethodChange}
            legend="Méthode d'ajout"
          />
        ),
        subtitle: variant === 'inline' ? title : undefined,
        tabLabel: 'Ajouter',
        content: (
          <div className="flex flex-col gap-3">
            {ficheParcelle ? (
              <ParcelleFiche
                millesime={millesime}
                parcelle={ficheParcelle}
                lookup={ficheLookup}
                selectedIds={selectedIds}
                unavailableIds={unavailableIds}
                onToggle={draft.toggleParcelle}
                onAddMissing={addPacageFromFiche}
                onRetry={() => pacages.lookupParcelle(ficheParcelle)}
                onClose={closeFiche}
              />
            ) : method === 'pacage' ? (
              <PacageMethod pacages={pacages} />
            ) : method === 'exploitations' ? (
              <ExploitationsMethod
                millesime={millesime}
                exploitations={exploitations}
                onRemoveRequest={removeExploitation.request}
                pickerContainerRef={pickerContainerRef}
              />
            ) : (
              <AddInstructions
                hasUnavailable={Boolean(unavailableRpgIds)}
                isPacageSearchAvailable={isPacageSearchAvailable}
              />
            )}
          </div>
        ),
      }}
      center={{
        tabLabel: 'Carte',
        content: (
          <WorkspaceMap
            mapRef={mapRef}
            pmtilesUrl={props.pmtilesUrl}
            millesime={millesime}
            isMillesimeLoading={props.isMillesimeLoading ?? false}
            onMillesimeChange={handleMillesimeChange}
            selectedParcelleIds={draft.selectedParcelleIds}
            unavailableParcelleIds={unavailableRpgIds?.[millesime]}
            onParcelleToggle={handleParcelleClick}
            aacs={props.aacs}
            focus={props.mapFocus ?? {}}
            layers={layers.map}
            baseMap={props.baseMap}
            onBaseMapChange={props.onBaseMapChange}
            markedParcelleId={ficheParcelle?.rpgId}
          />
        ),
      }}
      right={{
        title: panelTab === 'couches' ? 'Couches' : 'Sélection',
        tabLabel: 'Sélection et couches',
        badge: draft.selectedParcelles.length,
        headerContent: (
          <PanelTabs
            tab={panelTab}
            onTabChange={setPanelTab}
            selectionCount={draft.selectedParcelles.length}
          />
        ),
        content:
          panelTab === 'couches' ? (
            layers.panel
          ) : (
            <RemoveParcellesContext.Provider value={removeParcellesConfirm.request}>
              <SelectionPanel
                title={selectionTitle}
                millesime={millesime}
                parcelles={draft.selectedParcelles}
                addedParcelleIds={draft.addedParcelleIds}
                removedParcelles={draft.removedParcelles}
                onParcelleRestore={draft.toggleParcelle}
                onParcelleRemove={draft.toggleParcelle}
                onParcellesRemove={removeParcelles}
                onParcelleClick={showParcelle}
                exploitations={exploitations.isEnabled ? exploitations : undefined}
                pacages={isPacageSearchAvailable ? pacages : undefined}
                zoneExploitations={zoneExploitations}
                selectionPacages={selectionPacages}
                groupBy={groupBy}
                onGroupByChange={setGroupBy}
              />
            </RemoveParcellesContext.Provider>
          ),
      }}
      footer={
        <>
          <WorkspaceFooter
            millesime={millesime}
            parcelles={draft.selectedParcelles}
            changes={draft.changes}
            submitLabel={submitLabel}
            isSubmitting={props.isSubmitting ?? false}
            onCancel={requestClose}
            onSubmit={handleSubmit}
            onDiscard={onClose}
          />
          {removeExploitation.modal}
          {removeParcellesConfirm.modal}
        </>
      }
    />
  )
}
