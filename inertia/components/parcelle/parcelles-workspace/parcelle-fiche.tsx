import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'
import { useId } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'
import { plural } from '~/components/parcelle/parcelles-workspace/selection'
import type {
  AddedPacage,
  ParcelleLookup,
} from '~/components/parcelle/parcelles-workspace/use_pacages_draft'
import { getCultureByCode } from '~/functions/cultures_group'
import Loader from '~/ui/Loader'

type ParcelleFicheProps = {
  millesime: string
  parcelle: SelectedParcelle
  /** `null` quand le serveur ne lit pas les Parquet du RPG : la fiche n'a pas de PACAGE. */
  lookup: ParcelleLookup | null
  selectedIds: Set<string>
  /** Parcelles rattachées à une autre exploitation pour ce millésime. */
  unavailableIds: Set<string>
  onToggle: (parcelle: SelectedParcelle) => void
  onAddMissing: (group: AddedPacage) => void
  onRetry: () => void
  onClose: () => void
}

const mentionColor = fr.colors.decisions.text.mention.grey.default
const borderColor = fr.colors.decisions.border.default.grey.default

/*
 * Fiche de la parcelle cliquée sur la carte, dans le panneau d'ajout : sa place dans la
 * sélection, puis son PACAGE, dont les autres parcelles s'ajoutent d'un coup. Les parcelles
 * sélectionnées se gèrent ensuite dans le panneau « Sélection ».
 */
export default function ParcelleFiche(props: ParcelleFicheProps) {
  const { millesime, parcelle, lookup, selectedIds, unavailableIds, onToggle, onClose } = props
  const titleId = useId()
  const culture = getCultureByCode(parcelle.cultureCode)
  const metas = [
    parcelle.surface === null ? 'Surface non renseignée' : `${parcelle.surface} ha`,
    `RPG ${parcelle.rpgId}`,
    `millésime ${millesime}`,
  ]

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <span
          className="inline-block w-3 h-3 rounded-full shrink-0 fr-mt-1v"
          style={{ backgroundColor: culture.color }}
          aria-hidden="true"
        />
        <div className="flex flex-col flex-1 min-w-0">
          <h3 id={titleId} className="fr-text--md fr-text--bold fr-mb-0">
            {culture.label}
          </h3>
          <p className="fr-text--xs fr-mb-0" style={{ color: mentionColor }}>
            {metas.join(' · ')}
          </p>
        </div>
        <Button
          priority="tertiary no outline"
          size="small"
          iconId="fr-icon-close-line"
          title="Fermer la fiche"
          onClick={onClose}
        />
      </div>

      {/* Annoncé à chaque ajout ou retrait, la fiche restant ouverte */}
      <div aria-live="polite">
        {unavailableIds.has(parcelle.rpgId) ? (
          <p className="fr-text--sm fr-mb-0">
            Rattachée à une autre exploitation pour ce millésime : elle ne peut pas être ajoutée.
          </p>
        ) : selectedIds.has(parcelle.rpgId) ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className="fr-text--sm fr-mb-0"
              style={{ color: fr.colors.decisions.text.default.success.default }}
            >
              <span className="fr-icon-check-line fr-icon--sm fr-mr-1v" aria-hidden="true" />
              Ajoutée à votre sélection
            </p>
            <Button priority="tertiary" size="small" onClick={() => onToggle(parcelle)}>
              Retirer
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="fr-text--sm fr-mb-0">Pas dans votre sélection</p>
            <Button
              size="small"
              iconId="fr-icon-add-line"
              iconPosition="left"
              onClick={() => onToggle(parcelle)}
            >
              Ajouter
            </Button>
          </div>
        )}
      </div>

      {lookup && <PacageSection {...props} lookup={lookup} />}
    </section>
  )
}

function PacageSection({
  millesime,
  lookup,
  onRetry,
  ...props
}: ParcelleFicheProps & { lookup: ParcelleLookup }) {
  return (
    <div
      className="flex flex-col gap-2 fr-pt-2w"
      style={{ borderTop: `1px solid ${borderColor}` }}
      aria-live="polite"
    >
      <h4 className="fr-text--sm fr-text--bold fr-mb-0">
        {lookup.status === 'found' ? `PACAGE ${lookup.group.pacage}` : 'PACAGE'}
      </h4>
      {lookup.status === 'loading' && (
        <div className="flex flex-col items-center gap-2">
          {/* Le Loader se centre dans son conteneur : il garde ici sa propre largeur */}
          <div className="shrink-0" style={{ width: '1.5rem' }}>
            <Loader size="sm" />
          </div>
          <span className="fr-text--sm">Recherche du PACAGE…</span>
        </div>
      )}
      {lookup.status === 'error' && (
        <>
          <p className="fr-text--sm fr-mb-0">La recherche du PACAGE a échoué.</p>
          <Button
            size="small"
            priority="secondary"
            iconId="fr-icon-refresh-line"
            iconPosition="left"
            onClick={onRetry}
          >
            Réessayer
          </Button>
        </>
      )}
      {lookup.status === 'outsideZone' && (
        <p className="fr-text--sm fr-mb-0">
          Cette parcelle est hors de votre zone, vos AAC et leurs alentours : son PACAGE n’est pas
          consultable.
        </p>
      )}
      {lookup.status === 'notFound' && (
        <p className="fr-text--sm fr-mb-0">
          Aucun PACAGE trouvé pour cette parcelle dans le RPG {millesime}.
        </p>
      )}
      {lookup.status === 'found' && <PacageSummary {...props} group={lookup.group} />}
    </div>
  )
}

function PacageSummary({
  group,
  selectedIds,
  unavailableIds,
  onAddMissing,
}: Pick<ParcelleFicheProps, 'selectedIds' | 'unavailableIds' | 'onAddMissing'> & {
  group: AddedPacage
}) {
  const { parcelles, exploitant } = group
  const selectedCount = parcelles.filter((p) => selectedIds.has(p.rpgId)).length
  const missing = parcelles.filter((p) => !selectedIds.has(p.rpgId) && !unavailableIds.has(p.rpgId))

  return (
    <>
      <p className="fr-text--sm fr-mb-0" style={{ color: mentionColor }}>
        {[
          exploitant,
          selectedCount > 0
            ? `${selectedCount} sur ${plural(parcelles.length, 'parcelle')} dans votre sélection`
            : plural(parcelles.length, 'parcelle'),
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {missing.length > 0 && (
        <Button
          size="small"
          iconId="fr-icon-add-line"
          iconPosition="left"
          onClick={() => onAddMissing(group)}
        >
          {missing.length > 1
            ? `Ajouter les ${missing.length} autres parcelles`
            : 'Ajouter l’autre parcelle'}
        </Button>
      )}
      {selectedCount > 0 && (
        <p className="fr-text--xs fr-mb-0" style={{ color: mentionColor }}>
          <span className="fr-icon-arrow-right-line fr-icon--xs fr-mr-1v" aria-hidden="true" />
          Ses parcelles sélectionnées se gèrent dans « Sélection », à droite.
        </p>
      )}
    </>
  )
}
