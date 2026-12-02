import { useState } from 'react'

/** Période choisie parmi `years` (triées) : toutes les années tant que l'utilisateur n'a rien changé. */
export function useYearRange(years: number[]) {
  const [range, setRange] = useState<[number, number] | null>(null)
  return {
    from: range?.[0] ?? years[0],
    to: range?.[1] ?? years[years.length - 1],
    setRange,
  }
}
