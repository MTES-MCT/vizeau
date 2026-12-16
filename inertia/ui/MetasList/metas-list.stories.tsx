import { fr } from '@codegouvfr/react-dsfr'
import MetasList, { MetasListProps } from './index.js'

const meta = {
  title: 'UI/MetasList',
  component: MetasList,
  tags: ['autodocs'],
  argTypes: {
    metas: { control: 'object' },
    size: { control: 'radio', options: ['sm', 'md'] },
    color: { control: 'color' },
  },
  args: {
    metas: [
      { content: 'Meta 1', iconId: 'fr-icon-user-line' },
      { content: 'Meta 2', iconId: 'fr-icon-calendar-2-line' },
      { content: 'Meta 3', iconId: 'fr-icon-heart-line' },
      { content: 'Meta 4', iconId: 'fr-icon-map-pin-user-line' },
    ],
  } as MetasListProps,
}

export default meta

export const Défaut = {}

export const PetiteTaille = {
  args: {
    size: 'sm',
  },
}

export const Colorée = {
  args: {
    color: fr.colors.decisions.text.mention.grey.default,
  },
}

export const AvecInfoBulle = {
  args: {
    metas: [
      { content: 'Carcassonne (11)', iconId: 'fr-icon-government-line' },
      {
        content: 'Rattaché par position',
        iconId: 'fr-icon-map-pin-2-line',
        tooltip: "Lien avec l'AAC déduit de la position géographique.",
      },
    ],
  },
}
