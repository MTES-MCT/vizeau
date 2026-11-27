import { useState } from 'react'
import { useArgs } from 'storybook/preview-api'
import LegendItem, { LegendItemProps } from './index.js'
import NiveauMarker from '~/components/captage/niveau-marker'

const meta = {
  title: 'UI/LegendItem',
  component: LegendItem,
  tags: ['autodocs'],
  argTypes: {
    hint: { control: 'text', description: "Texte affiché dans l'infobulle" },
    label: { control: 'text', description: 'Texte affiché à côté de la couleur' },
    color: {
      control: 'text',
      description: 'Couleur de la légende (classe Tailwind ou couleur CSS)',
    },
    checked: { control: 'boolean', description: 'Indique si la légende est cochée' },
    disabled: { control: 'boolean', description: 'Indique si la légende est désactivée' },
    onChange: {
      action: 'changed',
      description: "Action déclenchée lors du changement de l'état de la légende",
    },
  },
  args: {
    hint: 'Ceci est une légende',
    label: 'Légende',
    color: 'bg-blue-500',
    checked: true,
    disabled: false,
    onChange: () => {},
  } as LegendItemProps,
  render: function Render(args: LegendItemProps) {
    const [, updateArgs] = useArgs<LegendItemProps>()
    return (
      <LegendItem
        {...args}
        onChange={() => {
          args.onChange()
          updateArgs({ checked: !args.checked })
        }}
      />
    )
  },
}

export default meta

export const Défaut = {}

export const SansCouleur = {
  args: {
    color: undefined,
  },
}

export const Désactivé = {
  args: {
    disabled: true,
    checked: false,
  },
}

export const AvecSymboleEtCompteur = {
  render: function Render() {
    const [checked, setChecked] = useState<Record<string, boolean>>({
      P1: true,
      P2: true,
      P3: true,
    })
    return (
      <div className="flex flex-col gap-1" style={{ width: 300 }}>
        {(['P1', 'P2', 'P3'] as const).map((niveau, index) => (
          <LegendItem
            key={niveau}
            label={niveau}
            symbol={<NiveauMarker statut="estimation" niveau={niveau} size={20} />}
            count={[18, 96, 161][index]}
            checked={checked[niveau]}
            onChange={() => setChecked((prev) => ({ ...prev, [niveau]: !prev[niveau] }))}
          />
        ))}
      </div>
    )
  },
}

export const AvecDescription = {
  args: {
    label: 'AAC',
    color: '#000091',
    hint: undefined,
    description:
      'Masquées par défaut : les points sont au centre de leur commune, pas à leur emplacement réel',
    checked: false,
  },
}
