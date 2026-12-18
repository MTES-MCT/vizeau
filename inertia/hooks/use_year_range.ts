import { useState } from 'react'

export function useYearRange(years: number[]) {
  const [range, setRange] = useState<[number, number] | null>(null)
  const [from, to] = range ?? [years[0], years[years.length - 1]]
  return { from, to, setRange }
}
