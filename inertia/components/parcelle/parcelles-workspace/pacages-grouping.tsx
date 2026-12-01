import Button from '@codegouvfr/react-dsfr/Button'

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
import EmptyPlaceholder from '~/ui/EmptyPlaceholder'

type PacagesGroupingProps = {
  millesime: string
  /** Parcelles affichées, après filtre éventuel par culture. */
  parcelles: SelectedParcelle[]
  addedParcelleIds: Set<string>
  pacages: PacagesDraft
  /** Filtre actif : les tiroirs sans parcelle filtrée sont masqués. */
  isFiltered?: boolean
  onParcelleClick: (parcelle: SelectedParcelle) => void
  onParcelleRemove: (parcelle: SelectedParcelle) => void
  onParcellesRemove: (parcelles: SelectedParcelle[]) => void
}

const listClassName = 'flex flex-col fr-mb-0 fr-mt-1w'
const listStyle = { listStyle: 'none', padding: 0 }

/*
 * Parcelles de la sélection rangées par PACAGE ajouté, dans l'ordre d'ajout, chacune dans un seul
 * tiroir. Les autres sont rassemblées à la fin : leur PACAGE n'est pas connu du navigateur, seuls
 * les PACAGE saisis par l'utilisateur le sont.
 */
export default function PacagesGrouping({
  millesime,
  parcelles,
  addedParcelleIds,
  pacages,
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
  const unknownParcelles = parcelles.filter((p) => !groupedRpgIds.has(p.rpgId))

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

  const countNew = (list: SelectedParcelle[]) =>
    list.filter((p) => addedParcelleIds.has(p.rpgId)).length

  if (groups.length === 0 && unknownParcelles.length === 0) {
    return (
      <EmptyPlaceholder
        label={`Aucun PACAGE ajouté pour le RPG ${millesime}`}
        illustrativeIcon="fr-icon-hashtag"
        hint="Ajoutez les parcelles d’un PACAGE avec la méthode « PACAGE »."
      />
    )
  }

  const visibleGroups = isFiltered ? groups.filter((g) => g.parcelles.length > 0) : groups

  if (visibleGroups.length === 0 && unknownParcelles.length === 0) {
    return (
      <EmptyPlaceholder
        label="Aucun PACAGE ne correspond aux filtres"
        illustrativeIcon="fr-icon-search-line"
      />
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {visibleGroups.map(({ group, parcelles: groupParcelles }) => {
        // Le résumé décrit le PACAGE entier, la liste et la répartition ce qui est filtré
        const total = group.parcelles.length
        const selected = pacages.getSelectedParcelles(group)
        const selectedCount = selected.length
        const missingCount = total - selectedCount
        return (
          <ParcellesDrawer
            key={group.pacage}
            title={`PACAGE ${group.pacage}`}
            summary={[
              plural(selectedCount, 'parcelle'),
              selectedCount === total ? 'PACAGE complet' : `${selectedCount} sur ${total}`,
              `${formatSurface(selected)} ha`,
            ].join(' · ')}
            newCount={countNew(groupParcelles)}
            culturesSegments={getCulturesSegments(groupParcelles)}
          >
            <div className="flex flex-wrap gap-2 fr-mt-1w">
              {missingCount > 0 && (
                <Button
                  priority="secondary"
                  size="small"
                  iconId="fr-icon-add-line"
                  onClick={() => pacages.addMissing(group)}
                >
                  {missingCount > 1
                    ? `Ajouter les ${missingCount} parcelles manquantes`
                    : 'Ajouter la parcelle manquante'}
                </Button>
              )}
              <RemoveAllButton
                groupName={`PACAGE ${group.pacage}`}
                count={selectedCount}
                note="Le PACAGE reste dans la liste, pour ajouter de nouveau ses parcelles."
                onConfirm={() => pacages.removeSelected(group)}
              />
            </div>
            {renderList(groupParcelles, group.exploitant)}
          </ParcellesDrawer>
        )
      })}
      {unknownParcelles.length > 0 && (
        <ParcellesDrawer
          title="PACAGE inconnu"
          summary={[
            plural(unknownParcelles.length, 'parcelle'),
            `${formatSurface(unknownParcelles)} ha`,
          ].join(' · ')}
          newCount={countNew(unknownParcelles)}
          culturesSegments={getCulturesSegments(unknownParcelles)}
        >
          <div className="fr-mt-1w">
            <RemoveAllButton
              groupName="PACAGE inconnu"
              count={unknownParcelles.length}
              onConfirm={() => onParcellesRemove(unknownParcelles)}
            />
          </div>
          {renderList(unknownParcelles, null)}
        </ParcellesDrawer>
      )}
    </div>
  )
}
