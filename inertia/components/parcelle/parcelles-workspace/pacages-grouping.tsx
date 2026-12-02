import Button from '@codegouvfr/react-dsfr/Button'
import { useEffect } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'
import ParcelleItem from '~/components/parcelle/parcelles-workspace/parcelle-item'
import ParcellesDrawer from '~/components/parcelle/parcelles-workspace/parcelles-drawer'
import { RemoveAllButton } from '~/components/parcelle/parcelles-workspace/remove-parcelles-modal'
import {
  formatSurface,
  getCulturesSegments,
  plural,
} from '~/components/parcelle/parcelles-workspace/selection'
import type { PacagesDraft } from '~/components/parcelle/parcelles-workspace/use_pacages_draft'
import type { SelectionPacages } from '~/components/parcelle/parcelles-workspace/use_selection_pacages'
import EmptyPlaceholder from '~/ui/EmptyPlaceholder'

type PacagesGroupingProps = {
  millesime: string
  /** Parcelles affichées, après filtre éventuel par culture. */
  parcelles: SelectedParcelle[]
  addedParcelleIds: Set<string>
  pacages: PacagesDraft
  /** PACAGE des autres parcelles de la sélection, cherchés par emprise. */
  selectionPacages: SelectionPacages
  /** PACAGE dont le tiroir doit s'ouvrir et prendre le focus, demandé depuis la fiche. */
  targetedPacage?: TargetedPacage | null
  /** Appelé une fois le tiroir demandé ouvert : la demande ne vaut qu'une fois. */
  onTargetedPacageReached?: () => void
  /** Filtre actif : les tiroirs sans parcelle filtrée sont masqués. */
  isFiltered?: boolean
  onParcelleClick: (parcelle: SelectedParcelle) => void
  onParcelleRemove: (parcelle: SelectedParcelle) => void
  onParcellesRemove: (parcelles: SelectedParcelle[]) => void
}

/** Demande d'ouvrir le tiroir d'un PACAGE : `request` change à chaque demande. */
export type TargetedPacage = { pacage: string; request: number }

const listClassName = 'flex flex-col fr-mb-0 fr-mt-1w'
const listStyle = { listStyle: 'none', padding: 0 }

/*
 * Parcelles de la sélection rangées par PACAGE, chacune dans un seul tiroir : d'abord les PACAGE
 * ajoutés, dans l'ordre d'ajout, puis ceux des autres parcelles, cherchés par emprise, les plus
 * fournis d'abord. Restent à la fin les parcelles sans PACAGE, et celles dont on le cherche.
 */
export default function PacagesGrouping({
  millesime,
  parcelles,
  addedParcelleIds,
  pacages,
  selectionPacages,
  targetedPacage,
  onTargetedPacageReached,
  isFiltered = false,
  onParcelleClick,
  onParcelleRemove,
  onParcellesRemove,
}: PacagesGroupingProps) {
  const groupedRpgIds = new Set<string>()
  // Un PACAGE dont toutes les parcelles ont été retirées disparaît, jusqu'au prochain ajout
  const withSelection = pacages.added.filter(
    (group) => pacages.getSelectedParcelles(group).length > 0
  )
  const groups = withSelection.map((group) => {
    const rpgIds = new Set(group.parcelles.map((p) => p.rpgId))
    const groupParcelles = parcelles.filter(
      (p) => rpgIds.has(p.rpgId) && !groupedRpgIds.has(p.rpgId)
    )
    groupParcelles.forEach((p) => groupedRpgIds.add(p.rpgId))
    return { group, parcelles: groupParcelles }
  })

  const foundGroups = new Map<string, SelectedParcelle[]>()
  const withoutPacage: SelectedParcelle[] = []
  const horsZone: SelectedParcelle[] = []
  const searching: SelectedParcelle[] = []
  const failed: SelectedParcelle[] = []
  const unlocated: SelectedParcelle[] = []
  for (const parcelle of parcelles) {
    if (groupedRpgIds.has(parcelle.rpgId)) continue
    // Sans position, la recherche par emprise est impossible : ne pas dire qu'elle n'a rien trouvé
    if (!parcelle.centroid) {
      unlocated.push(parcelle)
      continue
    }
    const pacage = selectionPacages.getPacage(parcelle)
    if (pacage === undefined) {
      if (selectionPacages.hasFailed(parcelle)) failed.push(parcelle)
      else searching.push(parcelle)
    } else if (selectionPacages.isHorsZone(parcelle)) horsZone.push(parcelle)
    else if (pacage === null) withoutPacage.push(parcelle)
    else foundGroups.set(pacage, [...(foundGroups.get(pacage) ?? []), parcelle])
  }
  const otherDrawers = [
    ...[...foundGroups]
      .sort(([a, listA], [b, listB]) => listB.length - listA.length || a.localeCompare(b))
      .map(([pacage, list]) => ({
        key: pacage,
        title: `PACAGE ${pacage}`,
        hint: undefined,
        list,
        // Le PACAGE complet n'est pas forcément chargé : voir `renderCompleteButton`
        pacage,
      })),
    ...(searching.length > 0
      ? [
          {
            key: 'recherche',
            title: 'PACAGE en cours de recherche',
            list: searching,
            pacage: null,
          },
        ]
      : []),
    ...(failed.length > 0
      ? [
          {
            key: 'echec',
            title: 'PACAGE inconnu',
            hint: 'La recherche du PACAGE de ces parcelles a échoué.',
            list: failed,
            pacage: null,
          },
        ]
      : []),
    ...(horsZone.length > 0
      ? [
          {
            key: 'hors-zone',
            title: 'Hors de votre zone',
            hint: 'Parcelles éloignées de vos AAC et de leurs alentours : leur PACAGE n’est pas consultable.',
            list: horsZone,
            pacage: null,
          },
        ]
      : []),
    ...(unlocated.length > 0
      ? [
          {
            key: 'non-localisee',
            title: 'PACAGE non recherché',
            hint: 'La position de ces parcelles n’est pas connue : leur PACAGE ne peut pas être cherché.',
            list: unlocated,
            pacage: null,
          },
        ]
      : []),
    ...(withoutPacage.length > 0
      ? [
          {
            key: 'sans',
            title: 'Sans PACAGE',
            hint: `Aucun PACAGE trouvé pour ces parcelles dans le RPG ${millesime}.`,
            list: withoutPacage,
            pacage: null,
          },
        ]
      : []),
  ]

  const renderList = (list: SelectedParcelle[], exploitant: string | null) => (
    <ul className={listClassName} style={listStyle}>
      {list.map((parcelle) => (
        <ParcelleItem
          key={parcelle.rpgId}
          parcelle={parcelle}
          isNew={addedParcelleIds.has(parcelle.rpgId)}
          exploitationName={exploitant ?? undefined}
          onClick={onParcelleClick}
          onRemove={onParcelleRemove}
        />
      ))}
    </ul>
  )

  const getFocusRequest = (pacage: string) =>
    targetedPacage?.pacage === pacage ? targetedPacage.request : undefined

  const countNew = (list: SelectedParcelle[]) =>
    list.filter((p) => addedParcelleIds.has(p.rpgId)).length

  const visibleGroups = isFiltered ? groups.filter((g) => g.parcelles.length > 0) : groups

  // Le tiroir d'un PACAGE trouvé par emprise n'apparaît qu'une fois la recherche faite : la demande
  // l'attend. Toujours sans tiroir ensuite (masqué par un filtre…), elle est abandonnée : le tiroir
  // ne doit pas prendre le focus plus tard, quand l'utilisateur sera ailleurs.
  const drawerKeys = new Set([
    ...visibleGroups.map(({ group }) => group.pacage),
    ...otherDrawers.map(({ key }) => key),
  ])
  const isTargetMissing = targetedPacage ? !drawerKeys.has(targetedPacage.pacage) : false
  // Les parcelles cherchées attendent aussi la pause qui précède la requête, sans chargement
  const isSearchDone = searching.length === 0 && !selectionPacages.isLoading
  useEffect(() => {
    if (isTargetMissing && isSearchDone) onTargetedPacageReached?.()
    // Seules comptent une nouvelle demande et la fin de la recherche
  }, [targetedPacage?.request, isSearchDone])

  // PACAGE trouvé par emprise : déjà chargé, on sait ce qui manque ; sinon il faut le charger
  const renderCompleteButton = (pacage: string) => {
    const known = pacages.getKnown(pacage)
    const missingCount = pacages.getKnownMissing(pacage)?.length
    if (known && missingCount === 0) return null
    const isCompleting = pacages.isCompleting(pacage)
    return (
      <Button
        // `.fr-btn` impose `width: fit-content` hors des layers : il faut forcer Tailwind
        className="w-full! justify-center"
        size="small"
        iconId="fr-icon-add-line"
        disabled={isCompleting}
        onClick={() => (known ? pacages.addMissing(known) : pacages.complete(pacage))}
      >
        {isCompleting
          ? 'Chargement du PACAGE…'
          : missingCount === 1
            ? 'Ajouter la parcelle manquante'
            : missingCount
              ? `Ajouter les ${missingCount} parcelles manquantes`
              : 'Ajouter les parcelles manquantes'}
      </Button>
    )
  }

  if (groups.length === 0 && otherDrawers.length === 0) {
    return (
      <EmptyPlaceholder
        label={`Aucun PACAGE ajouté pour le RPG ${millesime}`}
        illustrativeIcon="fr-icon-hashtag"
        hint="Ajoutez les parcelles d’un PACAGE avec la méthode « PACAGE »."
      />
    )
  }

  if (visibleGroups.length === 0 && otherDrawers.length === 0) {
    return (
      <EmptyPlaceholder
        label="Aucun PACAGE ne correspond aux filtres"
        illustrativeIcon="fr-icon-search-line"
      />
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {selectionPacages.isLoading && (
        <p className="fr-text--sm fr-mb-0" role="status">
          Recherche des PACAGE de la sélection…
        </p>
      )}
      {selectionPacages.hasError && (
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <p className="fr-text--sm fr-mb-0">La recherche de certains PACAGE a échoué.</p>
          <Button priority="tertiary" size="small" onClick={selectionPacages.retry}>
            Réessayer
          </Button>
        </div>
      )}
      {visibleGroups.map(({ group, parcelles: groupParcelles }) => {
        // Le résumé décrit le PACAGE entier, la liste et la répartition ce qui est filtré
        const total = group.parcelles.length
        const selected = pacages.getSelectedParcelles(group)
        const selectedCount = selected.length
        const missingCount = total - selectedCount
        return (
          <ParcellesDrawer
            key={group.pacage}
            focusRequest={getFocusRequest(group.pacage)}
            onFocusRequestHandled={onTargetedPacageReached}
            title={`PACAGE ${group.pacage}`}
            summary={[
              plural(selectedCount, 'parcelle'),
              selectedCount === total ? 'PACAGE complet' : `${selectedCount} sur ${total}`,
              `${formatSurface(selected)} ha`,
            ].join(' · ')}
            newCount={countNew(groupParcelles)}
            culturesSegments={getCulturesSegments(groupParcelles)}
            highlightParcelles={groupParcelles}
            highlightLabel={`Parcelles rattachées au PACAGE ${group.pacage}`}
            headerAction={
              <RemoveAllButton
                groupName={`PACAGE ${group.pacage}`}
                count={selectedCount}
                note="Son tiroir disparaîtra : pour remettre ses parcelles, recherchez de nouveau le PACAGE."
                onConfirm={() => pacages.removeSelected(group)}
              />
            }
            actions={
              missingCount > 0 && (
                <Button
                  // `.fr-btn` impose `width: fit-content` hors des layers : il faut forcer Tailwind
                  className="w-full! justify-center"
                  size="small"
                  iconId="fr-icon-add-line"
                  onClick={() => pacages.addMissing(group)}
                >
                  {missingCount > 1
                    ? `Ajouter les ${missingCount} parcelles manquantes`
                    : 'Ajouter la parcelle manquante'}
                </Button>
              )
            }
          >
            {renderList(groupParcelles, group.exploitant?.name ?? null)}
          </ParcellesDrawer>
        )
      })}
      {otherDrawers.map(({ key, title, hint, list, pacage }) => (
        <ParcellesDrawer
          key={key}
          focusRequest={getFocusRequest(key)}
          onFocusRequestHandled={onTargetedPacageReached}
          title={title}
          hint={hint}
          summary={[plural(list.length, 'parcelle'), `${formatSurface(list)} ha`].join(' · ')}
          newCount={countNew(list)}
          culturesSegments={getCulturesSegments(list)}
          highlightParcelles={list}
          highlightLabel={pacage ? `Parcelles rattachées au PACAGE ${pacage}` : undefined}
          headerAction={
            <RemoveAllButton
              groupName={title}
              count={list.length}
              onConfirm={() => onParcellesRemove(list)}
            />
          }
          actions={pacage && renderCompleteButton(pacage)}
        >
          {renderList(list, null)}
        </ParcellesDrawer>
      ))}
    </div>
  )
}
