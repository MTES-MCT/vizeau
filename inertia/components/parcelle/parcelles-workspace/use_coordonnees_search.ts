import { useRef, useState } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'

type Point = { x: number; y: number }

// « 48.85, 2.35 », « 48.85 -2.35 », « 48,85 ; 2,35 » ou « 48,85 2,35 ». Le tiret n'est jamais un
// séparateur : à l'ouest de la France, « 48.11-1.68 » se lirait aussi bien 1,68° Est que Ouest.
const PAIR_FORMATS = [
  /^([-+]?\d+(?:\.\d+)?)\s*[,;\s]\s*([-+]?\d+(?:\.\d+)?)$/,
  /^([-+]?\d+(?:,\d+)?)\s*(?:;|,\s|\s)\s*([-+]?\d+(?:,\d+)?)$/,
]

// Emprises [ouest, sud, est, nord] couvertes par le RPG : la métropole et les DROM
const RPG_EMPRISES = [
  [-5.3, 41.3, 9.6, 51.2],
  [-61.9, 14.3, -60.8, 16.6],
  [-54.7, 2.1, -51.6, 5.8],
  [55.2, -21.4, 55.9, -20.8],
  [44.9, -13.1, 45.4, -12.6],
]

const FORMAT_ERROR =
  'Saisissez la latitude puis la longitude en degrés décimaux, séparées par une virgule ou un espace, par exemple 48.8566, 2.3522.'
const SEARCH_FAILED_ERROR =
  'La recherche a échoué : la carte n’a pas pu charger les parcelles de ce point. Réessayez dans quelques instants.'

export type CoordonneesErrors = { coordonnees?: string; search?: string }

/** Latitude et longitude saisies, en degrés, `null` si le texte n'est pas un couple de nombres. */
function splitCoordonnees(text: string): [number, number] | null {
  const trimmed = text.trim()
  for (const format of PAIR_FORMATS) {
    const match = trimmed.match(format)
    if (match) return [Number(match[1].replace(',', '.')), Number(match[2].replace(',', '.'))]
  }
  return null
}

/** Point saisi, en degrés WGS 84, ou l'erreur de saisie. */
export function parseCoordonnees(text: string): { point: Point } | { error: string } {
  if (text.trim() === '') return { error: 'Indiquez la latitude et la longitude du point.' }
  const pair = splitCoordonnees(text)
  if (!pair) return { error: FORMAT_ERROR }
  const [latitude, longitude] = pair
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return {
      error:
        'Ces coordonnées ne sont pas en degrés : les coordonnées en mètres (Lambert 93…) ne sont pas acceptées.',
    }
  }
  const isInRpg = RPG_EMPRISES.some(
    ([west, south, east, north]) =>
      longitude >= west && longitude <= east && latitude >= south && latitude <= north
  )
  if (!isInRpg) {
    return {
      error:
        'Ce point est hors de la France métropolitaine et des départements d’outre-mer, que couvre le RPG. Vérifiez les coordonnées, la latitude d’abord.',
    }
  }
  return { point: { x: longitude, y: latitude } }
}

/**
 * Recherche d'une parcelle par ses coordonnées : la carte se centre sur le point et donne la
 * parcelle qui le contient. `onFound` reçoit une parcelle disponible ; une parcelle rattachée à
 * une autre exploitation (`isUnavailable`) n'est pas ajoutée.
 */
export function useCoordonneesSearch({
  millesime,
  findParcelleAt,
  isUnavailable,
  onFound,
}: {
  millesime: string
  findParcelleAt: (point: Point) => Promise<SelectedParcelle | null>
  isUnavailable: (rpgId: string) => boolean
  onFound: (parcelle: SelectedParcelle) => void
}) {
  const [value, setValue] = useState('')
  const [errors, setErrors] = useState<CoordonneesErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  // Une réponse arrivée après une autre recherche, une remise à zéro ou un changement de
  // millésime est ignorée
  const requestId = useRef(0)
  const latestMillesime = useRef(millesime)
  latestMillesime.current = millesime
  // Lus après l'attente de la carte : ceux du dernier rendu, qui connaissent la sélection à jour
  const callbacks = useRef({ isUnavailable, onFound })
  callbacks.current = { isUnavailable, onFound }

  const cancel = () => {
    requestId.current++
    setIsLoading(false)
    setErrors({})
  }

  const setCoordonnees = (newValue: string) => {
    setValue(newValue)
    setErrors({})
  }

  const search = async () => {
    const parsed = parseCoordonnees(value)
    if ('error' in parsed) {
      setErrors({ coordonnees: parsed.error })
      return
    }

    const id = ++requestId.current
    const searchedMillesime = millesime
    setErrors({})
    setIsLoading(true)
    try {
      const parcelle = await findParcelleAt(parsed.point)
      if (id !== requestId.current || searchedMillesime !== latestMillesime.current) return
      if (!parcelle) {
        setErrors({
          search: `Aucune parcelle du RPG ${searchedMillesime} à ces coordonnées. Vérifiez qu’elles sont en degrés décimaux, la latitude d’abord, ou essayez un autre millésime.`,
        })
      } else if (callbacks.current.isUnavailable(parcelle.rpgId)) {
        setErrors({
          search:
            'La parcelle à ces coordonnées est rattachée à une autre exploitation : elle ne peut pas être ajoutée.',
        })
      } else {
        setValue('')
        callbacks.current.onFound(parcelle)
      }
    } catch {
      if (id === requestId.current) setErrors({ search: SEARCH_FAILED_ERROR })
    } finally {
      if (id === requestId.current) setIsLoading(false)
    }
  }

  const reset = () => {
    cancel()
    setValue('')
  }

  return {
    value,
    setValue: setCoordonnees,
    errors,
    isLoading,
    search,
    /** Abandonne la recherche en cours et efface les erreurs, en gardant la saisie. */
    cancel,
    reset,
  }
}

export type CoordonneesSearch = ReturnType<typeof useCoordonneesSearch>
