import { useRef, useState } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'

type Point = { x: number; y: number }

const NUMBER_FORMAT = /^[-+]?\d+(?:[.,]\d+)?$/
// Couple collé d'un coup, tel que le copient la plupart des cartes en ligne : « 48.85, 2.35 »,
// ou avec des virgules décimales, « 48,85 ; 2,35 » ou « 48,85 2,35 »
const PAIR_FORMATS = [
  /^([-+]?\d+(?:\.\d+)?)\s*[,;\s]\s*([-+]?\d+(?:\.\d+)?)$/,
  /^([-+]?\d+(?:,\d+)?)\s*[;\s]\s*([-+]?\d+(?:,\d+)?)$/,
]

const SEARCH_FAILED_ERROR =
  'La recherche a échoué : la carte n’a pas pu charger les parcelles de ce point. Réessayez dans quelques instants.'

export type CoordonneesErrors = { latitude?: string; longitude?: string; search?: string }

/** Nombre décimal saisi, avec un point ou une virgule. `null` s'il n'en est pas un. */
function parseDegrees(value: string) {
  const trimmed = value.trim()
  return NUMBER_FORMAT.test(trimmed) ? Number(trimmed.replace(',', '.')) : null
}

function checkDegrees(value: string, label: string, max: number) {
  if (value.trim() === '') return `Indiquez la ${label}.`
  const degrees = parseDegrees(value)
  if (degrees === null) {
    return `La ${label} doit être un nombre en degrés décimaux, par exemple ${max === 90 ? '48.8566' : '2.3522'}.`
  }
  if (Math.abs(degrees) > max) {
    return `La ${label} doit être comprise entre -${max} et ${max} degrés. Les coordonnées en mètres (Lambert 93…) ne sont pas acceptées.`
  }
  return undefined
}

/** Latitude et longitude d'un couple collé dans un seul champ, `null` s'il n'en est pas un. */
export function splitCoordonneesPair(text: string): [string, string] | null {
  const trimmed = text.trim()
  for (const format of PAIR_FORMATS) {
    const match = trimmed.match(format)
    if (match) return [match[1], match[2]]
  }
  return null
}

/** Point saisi, en degrés WGS 84, ou les erreurs de chaque champ. */
export function parseCoordonnees(
  latitude: string,
  longitude: string
): { point: Point } | { errors: CoordonneesErrors } {
  const errors = {
    latitude: checkDegrees(latitude, 'latitude', 90),
    longitude: checkDegrees(longitude, 'longitude', 180),
  }
  if (errors.latitude || errors.longitude) return { errors }
  return { point: { x: parseDegrees(longitude)!, y: parseDegrees(latitude)! } }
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
  const [latitude, setLatitudeValue] = useState('')
  const [longitude, setLongitudeValue] = useState('')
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

  // Corriger un champ efface son erreur et celle de la recherche, pas celle de l'autre champ
  const setLatitude = (value: string) => {
    setLatitudeValue(value)
    setErrors(({ longitude: longitudeError }) => ({ longitude: longitudeError }))
  }
  const setLongitude = (value: string) => {
    setLongitudeValue(value)
    setErrors(({ latitude: latitudeError }) => ({ latitude: latitudeError }))
  }

  /** Remplit les deux champs si le texte collé est un couple latitude, longitude. */
  const pastePair = (text: string) => {
    const pair = splitCoordonneesPair(text)
    if (!pair) return false
    setLatitudeValue(pair[0])
    setLongitudeValue(pair[1])
    setErrors({})
    return true
  }

  const search = async () => {
    const parsed = parseCoordonnees(latitude, longitude)
    if ('errors' in parsed) {
      setErrors(parsed.errors)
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
        setLatitudeValue('')
        setLongitudeValue('')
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
    setLatitudeValue('')
    setLongitudeValue('')
  }

  return {
    latitude,
    longitude,
    setLatitude,
    setLongitude,
    pastePair,
    errors,
    isLoading,
    search,
    /** Abandonne la recherche en cours et efface les erreurs, en gardant la saisie. */
    cancel,
    reset,
  }
}

export type CoordonneesSearch = ReturnType<typeof useCoordonneesSearch>
