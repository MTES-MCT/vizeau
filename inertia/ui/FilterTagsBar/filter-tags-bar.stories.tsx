import { useState } from 'react'
import FilterTagsBar from './index.js'
import NiveauBadge, { Niveau } from '~/components/captage/niveau-badge'

const meta = {
  title: 'UI/FilterTagsBar',
  component: FilterTagsBar,
  tags: ['autodocs'],
}

export default meta

const NIVEAUX: { value: Niveau; count: number }[] = [
  { value: 'P1', count: 18 },
  { value: 'bloque', count: 34 },
  { value: 'P2', count: 96 },
  { value: 'indetermine', count: 134 },
  { value: 'P3', count: 161 },
]

export const RepartitionParEstimation = () => {
  const [pressed, setPressed] = useState<Set<string>>(new Set())
  return (
    <FilterTagsBar
      ariaLabel="Répartition par estimation Viz'eau"
      tags={NIVEAUX.map(({ value, count }) => ({
        value,
        count,
        label: <NiveauBadge statut="estimation" niveau={value} size="sm" />,
        isPressed: pressed.has(value),
      }))}
      onToggle={(value) =>
        setPressed((prev) => {
          const next = new Set(prev)
          next.has(value) ? next.delete(value) : next.add(value)
          return next
        })
      }
    />
  )
}

export const VuesDeTravail = () => {
  const [pressed, setPressed] = useState<string | null>(null)
  return (
    <FilterTagsBar
      ariaLabel="Vues de travail"
      tags={[
        {
          value: 'ecart',
          label: 'Estimation différente du statut administratif',
          count: 85,
          isPressed: pressed === 'ecart',
        },
        {
          value: 'manque',
          label: 'Indéterminés : il manque 1 ou 2 paramètres',
          count: 134,
          isPressed: pressed === 'manque',
        },
      ]}
      onToggle={(value) => setPressed((prev) => (prev === value ? null : value))}
    />
  )
}
