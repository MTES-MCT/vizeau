import { useState } from 'react'
import SingleSelectMenu, { SingleSelectMenuProps, OptionType } from './index'

const meta = {
  title: 'UI/SingleSelectMenu',
  component: SingleSelectMenu,
  tags: ['autodocs'],
  decorators: [
    (Story: React.ComponentType) => (
      <div style={{ height: '250px', maxWidth: '400px' }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    label: {
      control: 'text',
      description: 'Libellé affiché au-dessus du sélecteur.',
    },
    hint: {
      control: 'text',
      description: 'Texte indicatif affiché sous le libellé.',
    },
    placeholder: {
      control: 'text',
      description: "Texte affiché dans le déclencheur quand aucune option n'est sélectionnée.",
    },
    options: {
      control: 'object',
      description:
        "Liste des options. Une seule peut avoir `isSelected: true`.\n\nModèle :\n[\n  {\n    value: string | number,\n    label: string,\n    isSelected: boolean,\n    iconId?: string,  // identifiant de l'icône à afficher à gauche du label\n    group?: string,\n  }\n]",
    },
    initialSelectedOption: {
      control: 'object',
      description:
        "Option présélectionnée. Doit être une des options de la liste. Si `null`, aucune option n'est présélectionnée.",
    },
    onChange: {
      control: false,
      description: "Callback appelé lors de la sélection d'une option.",
    },
  },
  args: {} as SingleSelectMenuProps<string>,
}

export default meta

export const Défaut = () => {
  const [options, setOptions] = useState<OptionType<string>[]>([
    { value: 'option1', label: 'Option 1', isSelected: false },
    { value: 'option2', label: 'Option 2', isSelected: false },
    { value: 'option3', label: 'Option 3', isSelected: false },
    { value: 'option4', label: 'Option 4', isSelected: false },
    { value: 'option5', label: 'Option 5', isSelected: false },
    { value: 'option6', label: 'Option 6', isSelected: false },
    { value: 'option7', label: 'Option 7', isSelected: false },
    { value: 'option8', label: 'Option 8', isSelected: false },
    { value: 'option9', label: 'Option 9', isSelected: false },
  ])

  const handleChange = (selected: OptionType<string>) => {
    setOptions((prev) => prev.map((opt) => ({ ...opt, isSelected: opt.value === selected.value })))
  }

  return <SingleSelectMenu label="Choisir une option" options={options} onChange={handleChange} />
}

export const AvecSélectionInitiale = () => {
  const [options, setOptions] = useState<OptionType<string>[]>([
    { value: 'option1', label: 'Option 1', isSelected: false },
    { value: 'option2', label: 'Option 2', isSelected: true },
    { value: 'option3', label: 'Option 3', isSelected: false },
  ])

  const handleChange = (selected: OptionType<string>) => {
    setOptions((prev) => prev.map((opt) => ({ ...opt, isSelected: opt.value === selected.value })))
  }

  return (
    <SingleSelectMenu
      label="Choisir une option"
      hint="Une option est présélectionnée"
      options={options}
      onChange={handleChange}
    />
  )
}

export const AvecIcônes = () => {
  const [options, setOptions] = useState<OptionType<string>[]>([
    { value: 'option1', label: 'Option 1', isSelected: false, iconId: 'fr-icon-warning-fill' },
    { value: 'option2', label: 'Option 2', isSelected: false, iconId: 'fr-icon-error-fill' },
    { value: 'option3', label: 'Option 3', isSelected: false, iconId: 'fr-icon-info-fill' },
  ])

  const handleChange = (selected: OptionType<string>) => {
    setOptions((prev) => prev.map((opt) => ({ ...opt, isSelected: opt.value === selected.value })))
  }

  return <SingleSelectMenu label="Choisir une option" options={options} onChange={handleChange} />
}

export const AvecGroupes = () => {
  const [options, setOptions] = useState<OptionType<string>[]>([
    { value: 'fr', label: 'France', isSelected: false, group: 'Europe' },
    { value: 'de', label: 'Allemagne', isSelected: false, group: 'Europe' },
    { value: 'es', label: 'Espagne', isSelected: false, group: 'Europe' },
    { value: 'ma', label: 'Maroc', isSelected: false, group: 'Afrique' },
    { value: 'sn', label: 'Sénégal', isSelected: false, group: 'Afrique' },
  ])

  const handleChange = (selected: OptionType<string>) => {
    setOptions((prev) => prev.map((opt) => ({ ...opt, isSelected: opt.value === selected.value })))
  }

  return <SingleSelectMenu label="Sélectionner un pays" options={options} onChange={handleChange} />
}

export const AvecRecherche = () => {
  const substances = [
    'Atrazine',
    'Atrazine déséthyl',
    'Bentazone',
    'Chlortoluron',
    'Glyphosate',
    'AMPA',
    'Métolachlore',
    'ESA métolachlore',
    'OXA métolachlore',
    'Nitrates',
    'Nitrites',
    'Ammonium',
    'Simazine',
    'Terbuthylazine',
    'Diuron',
    'Isoproturon',
    'Chloridazone',
    'Desphényl chloridazone',
    'Métazachlore',
    'Dimétachlore',
  ]
  const groups = ['En dépassement', 'Sans dépassement', 'Non détectée']

  const [options, setOptions] = useState<OptionType<string>[]>(
    substances.map((label, index) => ({
      value: `substance-${index}`,
      label,
      isSelected: false,
      group: groups[index % groups.length],
      iconId: index % groups.length === 0 ? 'fr-icon-warning-fill' : undefined,
    }))
  )

  const handleChange = (selected: OptionType<string>) => {
    setOptions((prev) => prev.map((opt) => ({ ...opt, isSelected: opt.value === selected.value })))
  }

  return (
    <SingleSelectMenu
      label="Sélectionner une substance"
      options={options}
      onChange={handleChange}
    />
  )
}

export const SansLibellé = () => {
  const [options, setOptions] = useState<OptionType<string>[]>([
    { value: 'option1', label: 'Option 1', isSelected: false },
    { value: 'option2', label: 'Option 2', isSelected: false },
    { value: 'option3', label: 'Option 3', isSelected: false },
  ])

  const handleChange = (selected: OptionType<string>) => {
    setOptions((prev) => prev.map((opt) => ({ ...opt, isSelected: opt.value === selected.value })))
  }

  return (
    <SingleSelectMenu placeholder="Filtrer par statut…" options={options} onChange={handleChange} />
  )
}

export const SansOptions = () => {
  return <SingleSelectMenu label="Choisir une option" options={[]} onChange={() => {}} />
}

export const AvecBadge = () => {
  const [options, setOptions] = useState<OptionType<string>[]>([
    {
      value: 'NO3',
      label: 'Nitrates (en NO3)',
      group: 'En dépassement',
      iconId: 'fr-icon-warning-fill',
      badge: 'Estimation',
      isSelected: true,
    },
    {
      value: 'ENT',
      label: 'Entérocoques intestinaux',
      group: 'En dépassement',
      iconId: 'fr-icon-warning-fill',
      isSelected: false,
    },
    { value: 'NO2', label: 'Nitrites (en NO2)', group: 'Sans dépassement', isSelected: false },
  ])
  return (
    <SingleSelectMenu
      label="Substance"
      options={options}
      onChange={(option) =>
        setOptions((prev) =>
          prev.map((opt) => ({ ...opt, isSelected: opt.value === option.value }))
        )
      }
    />
  )
}
