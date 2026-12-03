import Badge from '@codegouvfr/react-dsfr/Badge'
import Button from '@codegouvfr/react-dsfr/Button'
import { useId, useMemo } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'
import CulturesRepartition from '~/components/parcelle/parcelles-workspace/cultures-repartition'
import {
  formatHectares,
  formatSurface,
  getCulturesSegments,
  plural,
} from '~/components/parcelle/parcelles-workspace/selection'
import type {
  AddedPacage,
  ParcelleLookup,
} from '~/components/parcelle/parcelles-workspace/use_pacages_draft'
import { getCultureByCode } from '~/functions/cultures_group'
import LabelInfo from '~/ui/LabelInfo'
import Loader from '~/ui/Loader'
import SmallSection from '~/ui/SmallSection'

type ParcelleFicheProps = {
  millesime: string
  parcelle: SelectedParcelle
  /**
   * Exploitation Viz'eau de la parcelle : `null` si aucune, `undefined` tant qu'on la cherche,
   * `'error'` si la recherche a échoué.
   */
  exploitation: FicheExploitation | null | undefined | 'error'
  /** `null` quand le serveur ne lit pas les Parquet du RPG : la fiche n'a pas de PACAGE. */
  lookup: ParcelleLookup | null
  selectedIds: Set<string>
  /** Parcelles ajoutées dans le brouillon, absentes de la sélection initiale. */
  addedIds: Set<string>
  /** Parcelles rattachées à une autre exploitation pour ce millésime. */
  unavailableIds: Set<string>
  onToggle: (parcelle: SelectedParcelle) => void
  onAddMissing: (group: AddedPacage) => void
  /** Montre le PACAGE dans la sélection, à droite : onglet « Par PACAGE », tiroir ouvert. */
  onShowPacage: (pacage: string) => void
  onRetry: () => void
  onClose: () => void
}

export type FicheExploitation = {
  name: string
  isHorsProjet: boolean
  /** Commentaire de l'utilisateur, connu seulement pour les exploitations chargées. */
  comment?: string | null
}

/*
 * Fiche de la parcelle cliquée sur la carte, dans le panneau d'ajout : sa place dans la
 * sélection, ses informations, son PACAGE, dont les autres parcelles s'ajoutent d'un coup, et le
 * commentaire laissé sur elle s'il y en a un. Les parcelles sélectionnées se gèrent ensuite dans
 * le panneau « Sélection ».
 */
export default function ParcelleFiche(props: ParcelleFicheProps) {
  const { millesime, parcelle, exploitation, lookup, selectedIds, addedIds, unavailableIds } = props
  const { onToggle, onClose } = props
  const titleId = useId()
  const culture = getCultureByCode(parcelle.cultureCode)
  const shownPacage =
    lookup?.status === 'found' && lookup.group.parcelles.some((p) => selectedIds.has(p.rpgId))
      ? lookup.group.pacage
      : null
  // Section affichée seulement si l'utilisateur a commenté la parcelle
  const comment = typeof exploitation === 'object' ? exploitation?.comment : null

  return (
    <section aria-labelledby={titleId} className="flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <h3 id={titleId} className="fr-text--lg fr-mb-0 flex items-center gap-2">
          <span
            className="inline-block w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: culture.color }}
            aria-hidden="true"
          />
          {culture.label}
        </h3>
        <Button
          priority="tertiary"
          size="small"
          iconId="fr-icon-close-line"
          title="Fermer la fiche"
          onClick={onClose}
        />
      </div>

      {/* Annoncé à chaque ajout ou retrait, la fiche restant ouverte */}
      <div aria-live="polite" className="fr-mt-4v fr-mb-1v">
        {unavailableIds.has(parcelle.rpgId) ? (
          <p className="fr-text--sm fr-mb-0">
            Rattachée à une autre exploitation pour ce millésime : elle ne peut pas être ajoutée.
          </p>
        ) : selectedIds.has(parcelle.rpgId) ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Un état, pas une notification : ajoutée dans ce brouillon, ou associée avant */}
            {addedIds.has(parcelle.rpgId) ? (
              <Badge small noIcon severity="success">
                Nouveau
              </Badge>
            ) : (
              <Badge small severity="info">
                Associée
              </Badge>
            )}
            <Button
              priority="tertiary no outline"
              size="small"
              iconId="fr-icon-arrow-go-back-line"
              iconPosition="left"
              onClick={() => onToggle(parcelle)}
            >
              Retirer
            </Button>
          </div>
        ) : (
          // Le clic sur la carte ajoutant la parcelle, elle n'est hors sélection qu'après un
          // retrait : le bouton l'annule, en miroir de « Retirer »
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge small noIcon>
              Retirée
            </Badge>
            <Button
              priority="tertiary no outline"
              size="small"
              iconId="fr-icon-arrow-go-forward-line"
              iconPosition="left"
              onClick={() => onToggle(parcelle)}
            >
              Remettre dans la sélection
            </Button>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <SmallSection
          title="Informations générales"
          iconId="fr-icon-pass-pending-line"
          priority="secondary"
          hasBorder
        >
          <div className="flex flex-col gap-2">
            <LabelInfo label="Numéro RPG" size="sm" icon="fr-icon-hashtag" info={parcelle.rpgId} />
            <LabelInfo label="Millésime" size="sm" icon="fr-icon-calendar-line" info={millesime} />
            <LabelInfo
              label="Surface admissible PAC"
              size="sm"
              icon="fr-icon-ruler-line"
              info={
                parcelle.surface === null
                  ? 'Non renseignée'
                  : `${formatHectares(parcelle.surface)} ha`
              }
            />
            <LabelInfo
              label="Exploitation"
              size="sm"
              icon="fr-icon-building-line"
              info={
                exploitation === undefined
                  ? 'Recherche…'
                  : exploitation === 'error'
                    ? 'Non disponible'
                    : exploitation === null
                      ? 'Non enregistrée dans Viz’eau'
                      : `${exploitation.name}${exploitation.isHorsProjet ? ' (hors projet)' : ''}`
              }
            />
          </div>
        </SmallSection>

        {lookup && (
          <SmallSection
            title={lookup.status === 'found' ? `PACAGE ${lookup.group.pacage}` : 'PACAGE'}
            iconId="fr-icon-hashtag"
            priority="secondary"
            hasBorder
            // Ouvre son tiroir à droite, s'il a des parcelles dans la sélection
            {...(shownPacage && {
              actionIcon: 'fr-icon-arrow-right-line',
              actionLabel: 'Voir ce PACAGE dans la sélection',
              handleAction: () => props.onShowPacage(shownPacage),
            })}
          >
            <PacageSection {...props} lookup={lookup} />
          </SmallSection>
        )}

        {comment && (
          <SmallSection
            title="Commentaire"
            iconId="fr-icon-draft-line"
            priority="secondary"
            hasBorder
          >
            <p className="fr-text--sm fr-mb-0 whitespace-pre-line">{comment}</p>
          </SmallSection>
        )}
      </div>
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
    <div className="flex flex-col gap-2" aria-live="polite">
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
  // Assolement du PACAGE entier, tel que déclaré, quelle que soit la sélection
  const culturesSegments = useMemo(() => getCulturesSegments(parcelles), [parcelles])
  const selectedLabel =
    selectedCount === 0
      ? null
      : selectedCount === parcelles.length
        ? parcelles.length > 1
          ? 'toutes sélectionnées'
          : 'sélectionnée'
        : `${selectedCount} sélectionnée${selectedCount > 1 ? 's' : ''}`

  return (
    <>
      <div className="flex flex-col gap-2">
        {exploitant && (
          <LabelInfo label="Déclarant" size="sm" icon="fr-icon-user-line" info={exploitant.name} />
        )}
        {/* Sans libellé : « Parcelles : 34 parcelles » bégaierait */}
        <LabelInfo
          size="sm"
          icon="fr-icon-collage-line"
          info={`${plural(parcelles.length, 'parcelle')}${selectedLabel ? ` (${selectedLabel})` : ''}`}
        />
        <LabelInfo
          label="Surface admissible PAC"
          size="sm"
          icon="fr-icon-ruler-line"
          info={`${formatSurface(parcelles)} ha`}
        />
      </div>
      <CulturesRepartition segments={culturesSegments} size="sm" />
      {missing.length > 0 && (
        <Button
          // `.fr-btn` impose `width: fit-content` hors des layers : il faut forcer Tailwind
          className="w-full! justify-center"
          size="small"
          iconId="fr-icon-add-line"
          iconPosition="left"
          onClick={() => onAddMissing(group)}
        >
          {missing.length > 1
            ? 'Ajouter les parcelles manquantes'
            : 'Ajouter la parcelle manquante'}
        </Button>
      )}
    </>
  )
}
