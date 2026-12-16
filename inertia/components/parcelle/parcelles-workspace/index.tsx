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
import CoordonneesMethod from '~/components/parcelle/parcelles-workspace/coordonnees-method'
import ExploitationsMethod from '~/components/parcelle/parcelles-workspace/exploitations-method'
import { usePacageSearchAvailable } from '~/components/parcelle/parcelles-workspace/pacage_search'
import PacageMethod from '~/components/parcelle/parcelles-workspace/pacage-method'
import ParcelleFiche from '~/components/parcelle/parcelles-workspace/parcelle-fiche'
import {
  type DrawerHighlight,
  DrawerHighlightContext,
} from '~/components/parcelle/parcelles-workspace/parcelles-drawer'
import PanelTabs, { PanelTab } from '~/components/parcelle/parcelles-workspace/panel-tabs'
import {
  formatHectares,
  type ParcellesSelection,
} from '~/components/parcelle/parcelles-workspace/selection'
import { useRemoveExploitationConfirm } from '~/components/parcelle/parcelles-workspace/remove-exploitation-modal'
import {
  RemoveParcellesContext,
  useRemoveParcellesConfirm,
} from '~/components/parcelle/parcelles-workspace/remove-parcelles-modal'
import type { TargetedPacage } from '~/components/parcelle/parcelles-workspace/pacages-grouping'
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
import { useCoordonneesSearch } from '~/components/parcelle/parcelles-workspace/use_coordonnees_search'
import { useSelectionPacages } from '~/components/parcelle/parcelles-workspace/use_selection_pacages'
import { useZoneExploitations } from '~/components/parcelle/parcelles-workspace/use_zone_exploitations'
import { useParcellesDraft } from '~/components/parcelle/parcelles-workspace/use_parcelles_draft'
import WorkspaceFooter, {
  discardModal,
} from '~/components/parcelle/parcelles-workspace/workspace-footer'
import WorkspaceMap from '~/components/parcelle/parcelles-workspace/workspace-map'
import { getCultureByCode } from '~/functions/cultures_group'
import { showFlashToasts } from '~/functions/flash_messages'
import { pluralize } from '~/functions/string'
import type { MapFocusContext } from '~/functions/map_focus'
import { getExploitationParcelles, getParcelleExploitations } from '~/functions/projet_parcelles'
import WorkspaceLayout from '~/ui/layouts/WorkspaceLayout'
import MethodTabs from '~/ui/MethodTabs'

export type { ParcellesSelection, WorkspaceExploitations }

const METHOD_GROUP_BY: Partial<Record<MethodValue, GroupBy>> = {
  carte: 'toutes',
  exploitations: 'exploitations',
  pacage: 'pacage',
  coordonnees: 'toutes',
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
  const [targetedPacage, setTargetedPacage] = useState<TargetedPacage | null>(null)
  // Parcelles du tiroir ciblé dans la sélection, entourées d'un halo sur la carte
  const [drawerHighlight, setDrawerHighlight] = useState<DrawerHighlight | null>(null)
  const drawerHighlightControls = useMemo(
    () => ({
      activeOwner: drawerHighlight?.owner ?? null,
      setHighlight: setDrawerHighlight,
      fitParcelles: (parcelles: SelectedParcelle[]) => mapRef.current?.fitParcelles(parcelles),
    }),
    [drawerHighlight?.owner]
  )
  // Numéro de la dernière demande : la demande est effacée une fois traitée, le compteur reste
  const targetedPacageRequest = useRef(0)
  const draft = useParcellesDraft(initialSelection, millesime, props.savedSelection)
  const exploitations = useExploitationsDraft(props.exploitations, millesime, draft)
  const isPacageSearchAvailable = usePacageSearchAvailable()
  const pacages = usePacagesDraft(millesime, draft, unavailableRpgIds?.[millesime])
  // Parcelle dont la fiche est ouverte dans le panneau d'ajout
  const [ficheParcelle, setFicheParcelle] = useState<SelectedParcelle | null>(null)
  // Pour nommer les exploitations hors projet, chargées à l'affichage de la sélection ou d'une
  // fiche
  const zoneExploitations = useZoneExploitations(
    millesime,
    (exploitations.isEnabled && panelTab === 'selection') || ficheParcelle !== null
  )
  // Cherchés seulement quand la sélection est affichée par PACAGE
  const selectionPacages = useSelectionPacages(
    millesime,
    draft.selectedParcelles,
    isPacageSearchAvailable && panelTab === 'selection' && groupBy === 'pacage'
  )
  const selectedIds = useMemo(() => new Set(draft.selectedParcelleIds), [draft.selectedParcelleIds])
  // Recherche du PACAGE de la parcelle ouverte
  const ficheLookup = pacages.lookup?.rpgId === ficheParcelle?.rpgId ? pacages.lookup : null
  const unavailableIds = useMemo(
    () => new Set(unavailableRpgIds?.[millesime] ?? []),
    [unavailableRpgIds, millesime]
  )
  const parcelleExploitations = useMemo(
    () => getParcelleExploitations(exploitations.list, millesime),
    [exploitations.list, millesime]
  )
  /** Exploitation de la parcelle de la fiche : celle du projet, avec le commentaire, sinon de la zone. */
  const getFicheExploitation = (parcelle: SelectedParcelle) => {
    const projet = parcelleExploitations.get(parcelle.rpgId)
    if (projet) {
      const saved = getExploitationParcelles(projet, millesime).find(
        ({ rpgId }) => rpgId === parcelle.rpgId
      )
      return { name: projet.name, isHorsProjet: false, comment: saved?.comment ?? null }
    }
    const zone = zoneExploitations.getExploitation(parcelle.rpgId)
    if (zone) return { name: zone.name, isHorsProjet: exploitations.isEnabled }
    if (zoneExploitations.status === 'error') return 'error' as const
    return zoneExploitations.status === 'loaded' ? null : undefined
  }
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
    // Hors du groupe ciblé, la parcelle serait éteinte avec le reste : le ciblage cesse
    setDrawerHighlight((current) =>
      current && !current.rpgIds.includes(parcelle.rpgId) ? null : current
    )
    if (isPacageSearchAvailable) pacages.lookupParcelle(parcelle)
    // Sans quoi la fiche resterait sur « Non disponible » après un échec
    if (zoneExploitations.status === 'error') zoneExploitations.retry()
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
    coordonnees.reset()
    closeFiche()
    setMillesime(defaultMillesime)
  }, [isOpen])

  const handleMillesimeChange = (newMillesime: string) => {
    // Les identifiants des parcelles changent d'un millésime à l'autre
    closeFiche()
    coordonnees.cancel()
    setMillesime(newMillesime)
    props.onMillesimeChange?.(newMillesime)
  }

  // Le panneau de droite montre la sélection rangée selon la méthode d'ajout choisie
  const handleMethodChange = (newMethod: MethodValue) => {
    setMethod(newMethod)
    closeFiche()
    coordonnees.cancel()
    const methodGroupBy = METHOD_GROUP_BY[newMethod]
    if (methodGroupBy) {
      setPanelTab('selection')
      changeGroupBy(methodGroupBy)
    }
  }

  const addParcelle = (parcelle: SelectedParcelle) => {
    draft.addParcelles([parcelle])
    // Culture et surface, comme dans la liste : de quoi reconnaître la parcelle ajoutée
    const details = [
      getCultureByCode(parcelle.cultureCode).label,
      parcelle.surface === null ? null : `${formatHectares(parcelle.surface)} ha`,
    ]
      .filter(Boolean)
      .join(', ')
    showFlashToasts({ success: { message: `Parcelle ajoutée à la sélection : ${details}` } })
  }

  const coordonnees = useCoordonneesSearch({
    millesime,
    findParcelleAt: async (point) => {
      if (!mapRef.current) throw new Error('Carte non chargée')
      return mapRef.current.findParcelleAt(point)
    },
    isUnavailable: (rpgId) => unavailableIds.has(rpgId),
    onFound: (parcelle) => {
      if (selectedIds.has(parcelle.rpgId)) {
        showFlashToasts({ info: { message: 'Cette parcelle est déjà dans la sélection.' } })
      } else {
        addParcelle(parcelle)
      }
      openFiche(parcelle)
    },
  })

  // Une parcelle cliquée sur la carte est ajoutée et sa fiche s'ouvre. Déjà sélectionnée, elle
  // le reste : on la retire explicitement, depuis la fiche.
  const handleParcelleClick = (parcelle: SelectedParcelle) => {
    if (!selectedIds.has(parcelle.rpgId)) addParcelle(parcelle)
    openFiche(parcelle)
  }

  // Remise dans la sélection depuis la fiche : annoncée comme un ajout au clic sur la carte
  const toggleFicheParcelle = (parcelle: SelectedParcelle) => {
    if (selectedIds.has(parcelle.rpgId)) draft.toggleParcelle(parcelle)
    else addParcelle(parcelle)
  }

  // Montre un PACAGE dans la sélection, à droite : son tiroir s'ouvre et prend le focus
  const showPacage = (pacage: string) => {
    setPanelTab('selection')
    setGroupBy('pacage')
    setTargetedPacage({ pacage, request: ++targetedPacageRequest.current })
  }

  // Le PACAGE ajouté depuis la fiche se retrouve dans son tiroir, à droite
  const addPacageFromFiche = (group: AddedPacage) => {
    pacages.addMissing(group)
    showPacage(group.pacage)
  }

  // Le tiroir demandé depuis la fiche ne reprend pas le focus à un prochain affichage
  const changePanelTab = (tab: PanelTab) => {
    setTargetedPacage(null)
    setPanelTab(tab)
  }
  const changeGroupBy = (value: GroupBy) => {
    setTargetedPacage(null)
    setGroupBy(value)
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
                exploitation={getFicheExploitation(ficheParcelle)}
                lookup={ficheLookup}
                selectedIds={selectedIds}
                addedIds={draft.addedParcelleIds}
                unavailableIds={unavailableIds}
                onToggle={toggleFicheParcelle}
                onAddMissing={addPacageFromFiche}
                onShowPacage={showPacage}
                onRetry={() => pacages.lookupParcelle(ficheParcelle)}
                onClose={closeFiche}
              />
            ) : method === 'coordonnees' ? (
              <CoordonneesMethod
                coordonnees={coordonnees}
                isPacageSearchAvailable={isPacageSearchAvailable}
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
            targetedGroup={
              drawerHighlight && {
                label: drawerHighlight.label,
                parcelleIds: drawerHighlight.rpgIds,
                onClear: () => setDrawerHighlight(null),
              }
            }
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
            onTabChange={changePanelTab}
            selectionCount={draft.selectedParcelles.length}
          />
        ),
        content:
          panelTab === 'couches' ? (
            layers.panel
          ) : (
            <RemoveParcellesContext.Provider value={removeParcellesConfirm.request}>
              <DrawerHighlightContext.Provider value={drawerHighlightControls}>
                <SelectionPanel
                  title={selectionTitle}
                  millesime={millesime}
                  parcelles={draft.selectedParcelles}
                  addedParcelleIds={draft.addedParcelleIds}
                  removedParcelles={draft.removedParcelles}
                  onParcelleRestore={draft.toggleParcelle}
                  onParcellesRemove={removeParcelles}
                  onParcelleClick={showParcelle}
                  exploitations={exploitations.isEnabled ? exploitations : undefined}
                  pacages={isPacageSearchAvailable ? pacages : undefined}
                  zoneExploitations={zoneExploitations}
                  selectionPacages={selectionPacages}
                  groupBy={groupBy}
                  onGroupByChange={changeGroupBy}
                  targetedPacage={targetedPacage}
                  onTargetedPacageReached={() => setTargetedPacage(null)}
                />
              </DrawerHighlightContext.Provider>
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
