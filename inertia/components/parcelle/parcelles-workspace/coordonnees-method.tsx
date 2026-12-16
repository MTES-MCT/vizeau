import { fr } from '@codegouvfr/react-dsfr'
import Alert from '@codegouvfr/react-dsfr/Alert'
import Button from '@codegouvfr/react-dsfr/Button'
import Input from '@codegouvfr/react-dsfr/Input'

import {
  type CoordonneesSearch,
  parseCoordonnees,
} from '~/components/parcelle/parcelles-workspace/use_coordonnees_search'

const DEGREES_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 8 })

/*
 * Méthode d'ajout « Coordonnées » : la parcelle qui contient le point est ajoutée comme au clic
 * sur la carte, et sa fiche propose les autres parcelles de son PACAGE.
 */
export default function CoordonneesMethod({
  coordonnees,
  isPacageSearchAvailable,
}: {
  coordonnees: CoordonneesSearch
  isPacageSearchAvailable: boolean
}) {
  const mentionColor = fr.colors.decisions.text.mention.grey.default
  const { errors, isLoading } = coordonnees

  const parsed = parseCoordonnees(coordonnees.value)
  const readPoint = 'point' in parsed ? parsed.point : null

  return (
    <div className="flex flex-col gap-3">
      <p className="fr-text--sm fr-mb-0">
        Saisissez les coordonnées d’un point : la parcelle qui le contient est ajoutée à votre
        sélection et sa fiche s’ouvre ici
        {isPacageSearchAvailable && ', avec les autres parcelles de son PACAGE'}.
      </p>

      <form
        noValidate
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          // Le champ reste actif pendant la recherche pour garder le focus : pas de double envoi
          if (!isLoading) coordonnees.search()
        }}
      >
        <Input
          className="fr-mb-0"
          label="Latitude, longitude"
          hintText="En degrés décimaux, la latitude d’abord, par exemple 48.8566, 2.3522"
          state={errors.coordonnees ? 'error' : 'default'}
          stateRelatedMessage={errors.coordonnees}
          nativeInputProps={{
            autoComplete: 'off',
            readOnly: isLoading,
            value: coordonnees.value,
            onChange: (event) => coordonnees.setValue(event.target.value),
          }}
        />
        {readPoint && !errors.coordonnees && (
          <p className="fr-text--xs fr-mb-0" style={{ color: mentionColor }}>
            Point lu : latitude {DEGREES_FORMAT.format(readPoint.y)} · longitude{' '}
            {DEGREES_FORMAT.format(readPoint.x)}
          </p>
        )}
        <Button type="submit" iconId="fr-icon-search-line" className="w-full justify-center">
          Rechercher la parcelle
        </Button>
        {isLoading && (
          <p className="fr-text--sm fr-mb-0" style={{ color: mentionColor }} role="status">
            Recherche en cours…
          </p>
        )}
        {/* Présente avant l'erreur, pour que les lecteurs d'écran l'annoncent */}
        <div role="alert">
          {errors.search && <Alert small severity="error" description={errors.search} />}
        </div>
      </form>

      <p className="fr-text--xs fr-mb-0" style={{ color: mentionColor }}>
        Coordonnées GPS (WGS 84), telles que les affichent cartes.gouv.fr ou l'application de
        cartographie d'un smartphone : vous pouvez les coller directement.
      </p>
    </div>
  )
}
