import SelectorMenu, { SelectorMenuProps } from './index'
import { useState } from 'react'

const meta = {
  title: 'UI/SelectorMenu',
  component: SelectorMenu,
  tags: ['autodocs'],
  decorators: [
    (Story: React.ComponentType) => (
      <div style={{ height: '360px' }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    options: {
      control: 'object',
      description:
        'Liste des options avec leur état de sélection et leurs actions.\n\nModèle obligatoire :\n[\n  {\n    value: string | number,\n    label: string,\n    isSelected: boolean,\n    group?: string,\n    actions?: [\n      {\n        label: string,\n        iconId?: string,\n        isCritical?: bool,\n        onClick: (value: string | number) => void,\n      }\n    ]\n  }\n]',
      type: { name: 'array', required: true },
      table: {
        type: {
          summary:
            '[{ value: string | number; label: string; isSelected: boolean; group?: string; actions?: DropdownAction[] }]',
        },
        defaultValue: { summary: '[]' },
      },
    },
    onOptionChange: {
      control: false,
      description:
        "Callback appelé lors de la sélection/désélection d'une option.\n\nModèle obligatoire :\n(option: { value: string | number; label: string; isSelected: boolean; group?: string; actions?: DropdownAction[] }) => void",
      type: { name: 'function', required: true },
      table: {
        type: {
          summary:
            '(option: { value: string | number; label: string; isSelected: boolean; group?: string; actions?: DropdownAction[] }) => void',
        },
      },
    },
  },
  args: {} as SelectorMenuProps<string>,
}

export default meta

export const Défaut = () => {
  const [options, setOptions] = useState([
    {
      value: 'option1',
      label: 'Option 1',
      isSelected: false,
      actions: [
        {
          value: 'action1',
          label: 'Action A',
          onClick: (value: string) => {
            alert(`Option supprimée : Action A pour ${value}`)
          },
        },
        {
          value: 'action2',
          label: 'Action B',
          onClick: (value: string) => {
            alert(`Action effectuée : Action B pour ${value}`)
          },
        },
      ],
    },
    { value: 'option2', label: 'Option 2', isSelected: true, actions: [] },
    { value: 'option3', label: 'Option 3', isSelected: false, actions: [] },
  ])

  const handleOptionChange = (updatedOption: {
    value: string
    label: string
    isSelected: boolean
    group?: string
    actions?: { value: string; label: string; onClick: (value: string) => void }[]
  }) => {
    setOptions((prev) =>
      prev.map((opt) =>
        opt.value === updatedOption.value ? { ...opt, isSelected: updatedOption.isSelected } : opt
      )
    )

    console.log('Option mise à jour:', updatedOption)
  }

  return (
    <div className="relative">
      <SelectorMenu
        options={options}
        onOptionChange={(updatedOption) => {
          console.log('Option mise à jour :', updatedOption)
          handleOptionChange(updatedOption)
        }}
      />
    </div>
  )
}

export const AvecGroupes = () => {
  const [options, setOptions] = useState([
    { value: 'option1', label: 'Option 1', isSelected: true, group: 'Groupe A', actions: [] },
    { value: 'option2', label: 'Option 2', isSelected: false, group: 'Groupe B', actions: [] },
    { value: 'option3', label: 'Option 3', isSelected: true, group: 'Groupe A', actions: [] },
    { value: 'option4', label: 'Option 4', isSelected: false, group: 'Groupe B', actions: [] },
  ])

  const handleOptionChange = (updatedOption: {
    value: string
    label: string
    isSelected: boolean
    group?: string
    actions?: { value: string; label: string; onClick: (value: string) => void }[]
  }) => {
    setOptions((prev) =>
      prev.map((opt) =>
        opt.value === updatedOption.value ? { ...opt, isSelected: updatedOption.isSelected } : opt
      )
    )

    console.log('Option mise à jour:', updatedOption)
  }

  return (
    <div className="relative">
      <SelectorMenu
        options={options}
        onOptionChange={(updatedOption) => {
          console.log('Option mise à jour :', updatedOption)
          handleOptionChange(updatedOption)
        }}
      />
    </div>
  )
}

const ESTIMATIONS = [
  { value: 'P1', label: 'P1 non exonérable, priorisable', count: 18 },
  { value: 'P2', label: 'P2 non exonérable, non priorisable', count: 96 },
  { value: 'P3', label: 'P3 exonérable', count: 161 },
]

export const AvecRechercheEtCompteurs = () => {
  const [selected, setSelected] = useState<Set<string>>(new Set(['P1']))
  return (
    <div className="relative">
      <SelectorMenu
        searchPlaceholder="Rechercher un niveau"
        onClearAll={() => setSelected(new Set())}
        options={ESTIMATIONS.map((opt) => ({
          ...opt,
          group: 'Niveaux',
          isSelected: selected.has(opt.value),
        }))}
        onOptionChange={(option) =>
          setSelected((prev) => {
            const next = new Set(prev)
            option.isSelected ? next.add(option.value) : next.delete(option.value)
            return next
          })
        }
      />
    </div>
  )
}

export const ChoixUnique = () => {
  const [value, setValue] = useState('dept')
  return (
    <div className="relative">
      <SelectorMenu
        type="radio"
        options={[
          { value: 'france', label: 'France entière', count: 991 },
          { value: 'bassin', label: 'Bassin Seine-Normandie', count: 632 },
          { value: 'region', label: 'Centre-Val de Loire', count: 727 },
          { value: 'dept', label: 'Eure-et-Loir (28)', count: 443 },
        ].map((opt) => ({ ...opt, group: 'Territoire', isSelected: opt.value === value }))}
        onOptionChange={(option) => setValue(option.value)}
      />
    </div>
  )
}
