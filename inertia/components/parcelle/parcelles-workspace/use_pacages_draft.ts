import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'
import {
  PACAGE_FORMAT,
  findParcellePacage,
  searchPacage,
  toSelectedParcelle,
} from '~/components/parcelle/parcelles-workspace/pacage_search'
import type { useParcellesDraft } from '~/components/parcelle/parcelles-workspace/use_parcelles_draft'
import { showFlashToasts } from '~/functions/flash_messages'
import { pluralize } from '~/functions/string'

const PACAGE_NOT_FOUND_ERROR =
  'Aucune parcelle trouvée pour ce numéro PACAGE. Vérifiez le numéro ou assurez-vous que les parcelles se situent dans votre périmètre géographique (vos AAC et leurs alentours immédiats).'
const SEARCH_FAILED_ERROR = 'La recherche a échoué. Réessayez dans quelques instants.'

/** PACAGE ajouté au brouillon, avec toutes ses parcelles disponibles. */
export type AddedPacage = {
  pacage: string
  /** Nom de l'exploitation déclarante, `null` s'il n'est pas connu. */
  exploitant: string | null
  parcelles: SelectedParcelle[]
}

/** Parcelle sans PACAGE à montrer : hors de la zone de l'utilisateur, ou absente du millésime. */
type NoPacage = 'outsideZone' | 'notFound'

/** Recherche du PACAGE de la parcelle ouverte dans la fiche. */
export type ParcelleLookup =
  | { rpgId: string; status: 'loading' | 'error' | NoPacage }
  | { rpgId: string; status: 'found'; group: AddedPacage }

/**
 * Pause attendue après un clic avant de chercher le PACAGE de la parcelle : des clics rapprochés
 * ne déclenchent qu'une recherche, pour la dernière parcelle choisie.
 */
const LOOKUP_DELAY_MS = 300

const notifySuccess = (message: string) => showFlashToasts({ success: { message } })

const knownKey = (millesime: string, rpgId: string) => `${millesime}:${rpgId}`

// Valeur par défaut stable : un nouveau tableau à chaque rendu relancerait les calculs mémoïsés
const NO_RPG_IDS: string[] = []

/**
 * Recherche par numéro PACAGE et PACAGE ajoutés au brouillon, par millésime. La recherche
 * ajoute directement les parcelles trouvées, sauf celles rattachées à une autre exploitation
 * (`unavailableRpgIds`).
 */
export function usePacagesDraft(
  millesime: string,
  draft: ReturnType<typeof useParcellesDraft>,
  unavailableRpgIds: string[] = NO_RPG_IDS
) {
  const { selectedParcelleIds, addParcelles, removeParcelles } = draft
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [added, setAdded] = useState<Record<string, AddedPacage[]>>({})
  const [lookup, setLookup] = useState<ParcelleLookup | null>(null)
  // Une réponse arrivée après un changement de millésime ou un autre clic est ignorée
  const requestId = useRef(0)
  const lookupRequestId = useRef(0)
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const cancelLookupRequest = useRef<(() => void) | null>(null)
  // PACAGE déjà reçus du serveur, par millésime et parcelle, avec toutes leurs parcelles (y
  // compris les indisponibles, filtrées à l'usage) : une parcelle voisine du même PACAGE se
  // passe alors de requête.
  const knownPacages = useRef(new Map<string, AddedPacage | NoPacage>())

  const selectedIds = useMemo(() => new Set(selectedParcelleIds), [selectedParcelleIds])
  // Sélection à jour au retour d'une requête, la carte restant cliquable pendant la recherche
  const latestSelectedIds = useRef(selectedIds)
  useEffect(() => {
    latestSelectedIds.current = selectedIds
  }, [selectedIds])
  const unavailableIds = useMemo(() => new Set(unavailableRpgIds), [unavailableRpgIds])

  // L'annulation n'arrête que l'attente côté navigateur : le serveur termine sa recherche. Le
  // délai avant envoi et les PACAGE déjà connus évitent, eux, les requêtes superflues.
  const cancelPendingLookup = useCallback(() => {
    lookupRequestId.current++
    clearTimeout(lookupTimer.current)
    cancelLookupRequest.current?.()
    cancelLookupRequest.current = null
  }, [])

  // Pas de recherche lancée une fois le composant démonté
  useEffect(() => cancelPendingLookup, [cancelPendingLookup])

  const closeLookup = useCallback(() => {
    cancelPendingLookup()
    setLookup(null)
  }, [cancelPendingLookup])

  const clear = useCallback(() => {
    requestId.current++
    closeLookup()
    setValue('')
    setError(null)
    setIsLoading(false)
  }, [closeLookup])

  // Chaque millésime a ses propres parcelles : une recherche en cours n'est plus valable
  useEffect(clear, [millesime])

  /** Garde le PACAGE reçu, pour reconnaître ensuite chacune de ses parcelles sans requête. */
  const learn = (group: AddedPacage) => {
    for (const { rpgId } of group.parcelles) {
      knownPacages.current.set(knownKey(millesime, rpgId), group)
    }
  }

  const remember = (group: AddedPacage) =>
    setAdded((previous) => {
      const current = previous[millesime] ?? []
      if (current.some(({ pacage }) => pacage === group.pacage)) return previous
      return { ...previous, [millesime]: [...current, group] }
    })

  const search = async () => {
    if (!PACAGE_FORMAT.test(value)) return
    const pacage = value
    const id = ++requestId.current
    setError(null)
    setIsLoading(true)
    try {
      const result = await searchPacage(pacage, millesime)
      if (id !== requestId.current) return
      // Hors de la zone de l'utilisateur ou absent du millésime : même message
      if (result?.status !== 'found') {
        setError(PACAGE_NOT_FOUND_ERROR)
        return
      }
      const { parcelles } = result
      const exploitant = result.exploitation?.name ?? null
      learn({ pacage, exploitant, parcelles: parcelles.map(toSelectedParcelle) })
      const available = parcelles
        .filter((p) => !unavailableIds.has(p.rpgId))
        .map(toSelectedParcelle)
      if (available.length === 0) {
        const owner = parcelles.find((p) => p.exploitation)?.exploitation?.name
        setError(
          `Les parcelles de ce PACAGE sont déjà rattachées à ${owner ?? 'une autre exploitation'}. Une parcelle ne peut appartenir qu’à une seule exploitation par millésime.`
        )
        return
      }
      const toAdd = available.filter((p) => !latestSelectedIds.current.has(p.rpgId))
      addParcelles(toAdd)
      remember({ pacage, exploitant, parcelles: available })
      const rattacheesCount = parcelles.length - available.length
      notifySuccess(
        [
          toAdd.length > 0
            ? `${pluralize(toAdd.length, 'parcelle ajoutée', 'parcelles ajoutées')} depuis le PACAGE ${pacage}`
            : `PACAGE ${pacage} ajouté, ses parcelles étaient déjà sélectionnées`,
          rattacheesCount > 0 &&
            `${pluralize(rattacheesCount, 'parcelle ignorée', 'parcelles ignorées')}, rattachée${rattacheesCount > 1 ? 's' : ''} à une autre exploitation`,
        ]
          .filter(Boolean)
          .join(' · ')
      )
      setValue('')
    } catch {
      if (id !== requestId.current) return
      setError(SEARCH_FAILED_ERROR)
    } finally {
      if (id === requestId.current) setIsLoading(false)
    }
  }

  /**
   * Cherche le PACAGE de la parcelle ouverte dans la fiche. Seule la dernière parcelle compte :
   * la recherche précédente n'a plus d'objet.
   */
  const lookupParcelle = (parcelle: SelectedParcelle) => {
    cancelPendingLookup()
    const { rpgId } = parcelle
    const key = knownKey(millesime, rpgId)
    const known = knownPacages.current.get(key)
    if (known) {
      setLookup(
        typeof known === 'string'
          ? { rpgId, status: known }
          : { rpgId, status: 'found', group: known }
      )
      return
    }

    setLookup({ rpgId, status: 'loading' })
    const id = lookupRequestId.current
    lookupTimer.current = setTimeout(async () => {
      try {
        const found = await findParcellePacage(parcelle, millesime, (cancel) => {
          cancelLookupRequest.current = cancel
        })
        // `null` : paramètres invalides, comme une parcelle sans centroïde
        const status = found?.status ?? 'notFound'
        if (!found || found.status !== 'found') {
          if (found) knownPacages.current.set(key, found.status)
          if (id === lookupRequestId.current) setLookup({ rpgId, status: status as NoPacage })
          return
        }
        const group: AddedPacage = {
          pacage: found.pacage,
          exploitant: found.exploitation?.name ?? null,
          parcelles: found.parcelles.map(toSelectedParcelle),
        }
        learn(group)
        if (id === lookupRequestId.current) setLookup({ rpgId, status: 'found', group })
      } catch {
        // Annulée par une recherche plus récente, ou en échec : seul l'échec s'affiche
        if (id === lookupRequestId.current) setLookup({ rpgId, status: 'error' })
      } finally {
        if (id === lookupRequestId.current) cancelLookupRequest.current = null
      }
    }, LOOKUP_DELAY_MS)
  }

  /**
   * Ajoute les parcelles disponibles d'un PACAGE qui ne sont pas encore sélectionnées, et le
   * range parmi les PACAGE ajoutés.
   */
  const addMissing = (group: AddedPacage) => {
    // Rattachées à une autre exploitation : ni ajoutées ni retenues avec le PACAGE
    const available = group.parcelles.filter((p) => !unavailableIds.has(p.rpgId))
    const missing = available.filter((p) => !selectedIds.has(p.rpgId))
    addParcelles(missing)
    remember({ ...group, parcelles: available })
    notifySuccess(
      `${pluralize(missing.length, 'parcelle ajoutée', 'parcelles ajoutées')} depuis le PACAGE ${group.pacage}`
    )
  }

  /** Retire de la sélection toutes les parcelles du PACAGE, qui reste parmi les PACAGE ajoutés. */
  const removeSelected = (group: AddedPacage) => {
    const selected = group.parcelles.filter((p) => selectedIds.has(p.rpgId))
    removeParcelles(new Set(selected.map(({ rpgId }) => rpgId)))
    notifySuccess(
      `${pluralize(selected.length, 'parcelle retirée', 'parcelles retirées')} du PACAGE ${group.pacage}`
    )
  }

  const millesimeAdded = useMemo(() => added[millesime] ?? [], [added, millesime])

  // Nom de l'exploitation déclarante des parcelles ajoutées par PACAGE, quand il est connu
  const exploitantByRpgId = useMemo(() => {
    const names = new Map<string, string>()
    for (const group of millesimeAdded) {
      if (!group.exploitant) continue
      for (const parcelle of group.parcelles) names.set(parcelle.rpgId, group.exploitant)
    }
    return names
  }, [millesimeAdded])

  const reset = useCallback(() => {
    clear()
    knownPacages.current.clear()
    setAdded({})
  }, [clear])

  return {
    value,
    /** Ne garde que les chiffres, et les lettres A et B des PACAGE corses, 9 au plus. */
    setValue: (input: string) => {
      setValue(
        input
          .toUpperCase()
          .replace(/[^\dAB]/g, '')
          .slice(0, 9)
      )
      setError(null)
    },
    isValid: PACAGE_FORMAT.test(value),
    error,
    isLoading,
    search,
    added: millesimeAdded,
    getExploitant: (rpgId: string) => exploitantByRpgId.get(rpgId),
    /** Parcelles du PACAGE encore sélectionnées, indépendamment des filtres du panneau. */
    getSelectedParcelles: (group: AddedPacage) =>
      group.parcelles.filter((p) => selectedIds.has(p.rpgId)),
    addMissing,
    removeSelected,
    lookup,
    lookupParcelle,
    closeLookup,
    reset,
  }
}

export type PacagesDraft = ReturnType<typeof usePacagesDraft>
