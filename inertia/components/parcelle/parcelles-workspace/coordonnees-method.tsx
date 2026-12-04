import type { ClipboardEvent } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import Alert from '@codegouvfr/react-dsfr/Alert'
import Button from '@codegouvfr/react-dsfr/Button'
import Input from '@codegouvfr/react-dsfr/Input'

import type { CoordonneesSearch } from '~/components/parcelle/parcelles-workspace/use_coordonnees_search'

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

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (coordonnees.pastePair(event.clipboardData.getData('text'))) event.preventDefault()
  }

  const fieldProps = {
    inputMode: 'decimal' as const,
    autoComplete: 'off',
    readOnly: isLoading,
    onPaste: handlePaste,
  }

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
          // Les champs restent actifs pendant la recherche pour garder le focus : pas de double envoi
          if (!isLoading) coordonnees.search()
        }}
      >
        <Input
          className="fr-mb-0"
          label="Latitude"
          hintText="En degrés décimaux, par exemple 48.8566"
          state={errors.latitude ? 'error' : 'default'}
          stateRelatedMessage={errors.latitude}
          nativeInputProps={{
            ...fieldProps,
            value: coordonnees.latitude,
            onChange: (event) => coordonnees.setLatitude(event.target.value),
          }}
        />
        <Input
          className="fr-mb-0"
          label="Longitude"
          hintText="En degrés décimaux, par exemple 2.3522"
          state={errors.longitude ? 'error' : 'default'}
          stateRelatedMessage={errors.longitude}
          nativeInputProps={{
            ...fieldProps,
            value: coordonnees.longitude,
            onChange: (event) => coordonnees.setLongitude(event.target.value),
          }}
        />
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

      <ul className="fr-text--xs fr-mb-0" style={{ color: mentionColor }}>
        <li>
          Coordonnées GPS (WGS 84), telles que les donnent Géoportail ou un téléphone. Vous pouvez
          coller « latitude, longitude » d’un coup dans l’un des champs.
        </li>
        <li>La carte se centre sur le point, même si aucune parcelle ne s’y trouve.</li>
      </ul>
    </div>
  )
}
