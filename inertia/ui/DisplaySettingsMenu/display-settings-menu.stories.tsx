import { useState } from 'react'
import DisplaySettingsMenu from './index.js'

const meta = {
  title: 'UI/DisplaySettingsMenu',
  component: DisplaySettingsMenu,
  tags: ['autodocs'],
  decorators: [
    (Story: React.ComponentType) => (
      <div
        style={{
          height: 620,
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
        }}
      >
        <Story />
      </div>
    ),
  ],
}

export default meta

const COLUMNS = [
  { value: 'nom', label: 'Point et identifiants', isDisabled: true },
  { value: 'nature', label: 'Origine' },
  { value: 'commune', label: 'Commune' },
  { value: 'organisme', label: 'Organisme responsable' },
  { value: 'administratif', label: 'Statut administratif en vigueur' },
  { value: 'estimation', label: "Estimation Viz'eau" },
  { value: 'parametres', label: 'Paramètres à l’origine de l’estimation' },
]

export const Défaut = () => {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [groupBy, setGroupBy] = useState('')
  return (
    <DisplaySettingsMenu
      columns={COLUMNS.map((column) => ({ ...column, isVisible: !hidden.has(column.value) }))}
      onColumnToggle={(value) =>
        setHidden((prev) => {
          const next = new Set(prev)
          next.has(value) ? next.delete(value) : next.add(value)
          return next
        })
      }
      hint="L’export contient toujours toutes les colonnes."
      groupOptions={[
        { value: 'administratif', label: 'Statut administratif' },
        { value: 'estimation', label: "Estimation Viz'eau" },
        { value: 'organisme', label: 'Organisme responsable' },
        { value: 'departement', label: 'Département' },
      ]}
      groupBy={groupBy}
      onGroupByChange={setGroupBy}
    />
  )
}
