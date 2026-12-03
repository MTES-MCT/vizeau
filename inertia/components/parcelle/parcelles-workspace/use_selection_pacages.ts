import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { SelectedParcelle } from '~/components/map/parcelles-selection-map'
import { loadEmprisePacages } from '~/components/parcelle/parcelles-workspace/pacage_search'
import type { Bbox } from '#types/rpg'

/**
 * Maille de regroupement des parcelles dont on cherche le PACAGE, en degrés : une requête par
 * maille, sous le côté maximal de 0,25° accepté par le serveur, marge comprise.
 */
const CELL_DEGREES = 0.2
// Marge autour des centroïdes (environ 50 m) : les tuiles arrondissent les coordonnées
const CENTROID_MARGIN = 0.0005
/** Pause après une modification de la sélection : des clics rapprochés ne font qu'une requête. */
const DELAY_MS = 300

const toKey = (millesime: string, rpgId: string) => `${millesime}:${rpgId}`

/** Parcelle hors de la zone de l'utilisateur : son PACAGE n'est pas consultable. */
const HORS_ZONE = Symbol('horsZone')

function getEmprise(parcelles: SelectedParcelle[]): Bbox {
  const xs = parcelles.map((p) => p.centroid!.x)
  const ys = parcelles.map((p) => p.centroid!.y)
  return [
    Math.min(...xs) - CENTROID_MARGIN,
    Math.min(...ys) - CENTROID_MARGIN,
    Math.max(...xs) + CENTROID_MARGIN,
    Math.max(...ys) + CENTROID_MARGIN,
  ]
}

/**
 * PACAGE des parcelles de la sélection, cherchés par emprise tant que `enabled` est vrai. Les
 * résultats sont gardés, par millésime : une parcelle déjà cherchée ne l'est plus. Une parcelle
 * sans centroïde, hors de la zone de l'utilisateur ou absente du RPG n'a pas de PACAGE.
 */
export function useSelectionPacages(
  millesime: string,
  parcelles: SelectedParcelle[],
  enabled: boolean
) {
  // PACAGE par parcelle, `null` si elle n'en a pas, `HORS_ZONE` s'il n'est pas consultable
  const [known, setKnown] = useState(new Map<string, string | null | typeof HORS_ZONE>())
  const [loadingCount, setLoadingCount] = useState(0)
  // Parcelles dont la recherche a échoué, jusqu'au prochain essai
  const [failed, setFailed] = useState(new Set<string>())
  // Parcelles en cours de recherche
  const pending = useRef(new Set<string>())

  useEffect(() => {
    if (!enabled) return
    const isMissing = (parcelle: SelectedParcelle) => {
      const key = toKey(millesime, parcelle.rpgId)
      return (
        parcelle.centroid !== undefined &&
        !known.has(key) &&
        !pending.current.has(key) &&
        !failed.has(key)
      )
    }
    const missing = parcelles.filter(isMissing)
    if (missing.length === 0) return

    const timer = setTimeout(() => {
      const cells = new Map<string, SelectedParcelle[]>()
      for (const parcelle of missing) {
        const { x, y } = parcelle.centroid!
        const cell = `${Math.floor(x / CELL_DEGREES)}:${Math.floor(y / CELL_DEGREES)}`
        cells.set(cell, [...(cells.get(cell) ?? []), parcelle])
      }

      for (const cellParcelles of cells.values()) {
        const keys = cellParcelles.map((p) => toKey(millesime, p.rpgId))
        keys.forEach((key) => pending.current.add(key))
        setLoadingCount((count) => count + 1)
        loadEmprisePacages(millesime, getEmprise(cellParcelles))
          .then((result) => {
            if (!result) throw new Error('Emprise refusée')
            setKnown((previous) => {
              const next = new Map(previous)
              // Les parcelles cherchées sans résultat, puis toutes celles de l'emprise : leurs
              // voisines sélectionnées plus tard se passeront de requête
              const notFound = result.horsZone === 'all' ? HORS_ZONE : null
              keys.forEach((key) => next.set(key, notFound))
              if (result.horsZone !== 'all') {
                for (const rpgId of result.horsZone) next.set(toKey(millesime, rpgId), HORS_ZONE)
              }
              for (const { pacage, rpgIds } of result.pacages) {
                for (const rpgId of rpgIds) next.set(toKey(millesime, rpgId), pacage)
              }
              return next
            })
          })
          .catch(() => {
            setFailed((previous) => {
              const next = new Set(previous)
              keys.forEach((key) => next.add(key))
              return next
            })
          })
          .finally(() => {
            keys.forEach((key) => pending.current.delete(key))
            setLoadingCount((count) => count - 1)
          })
      }
    }, DELAY_MS)
    return () => clearTimeout(timer)
  }, [enabled, millesime, parcelles, known, failed])

  // Un nouvel ensemble relance la recherche des parcelles en échec
  const retry = useCallback(() => setFailed(new Set()), [])

  // Seuls comptent les échecs du millésime affiché
  const hasError = useMemo(
    () => [...failed].some((key) => key.startsWith(`${millesime}:`)),
    [failed, millesime]
  )

  return {
    isLoading: loadingCount > 0,
    hasError,
    retry,
    /**
     * PACAGE de la parcelle, `null` si elle n'en a pas ou qu'il n'est pas consultable,
     * `undefined` si on ne le sait pas encore. Une parcelle sans centroïde, jamais cherchée, est
     * à distinguer avant d'appeler cette fonction.
     */
    getPacage: (parcelle: SelectedParcelle) => {
      if (!parcelle.centroid) return null
      const pacage = known.get(toKey(millesime, parcelle.rpgId))
      return pacage === HORS_ZONE ? null : pacage
    },
    /** La recherche du PACAGE de la parcelle a échoué. */
    hasFailed: (parcelle: SelectedParcelle) => failed.has(toKey(millesime, parcelle.rpgId)),
    /** La parcelle est hors de la zone de l'utilisateur : son PACAGE n'est pas consultable. */
    isHorsZone: (parcelle: SelectedParcelle) =>
      known.get(toKey(millesime, parcelle.rpgId)) === HORS_ZONE,
  }
}

export type SelectionPacages = ReturnType<typeof useSelectionPacages>
