import SparklineCard, { SparklineCardProps } from './index'
import { getCultureColorByLabel } from '~/functions/cultures_group'

const meta = {
  title: 'UI/Charts/SparklineCard',
  component: SparklineCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          "Carte d'évolution pour des petits multiples : dernière valeur connue, évolution en pourcentage entre la première et la dernière valeur, et mini-courbe à sa propre échelle. Une valeur `null` interrompt la courbe.",
      },
    },
  },
  decorators: [
    (Story: React.ComponentType) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    label: { control: 'text', description: 'Nom de la série, tronqué sur une ligne.' },
    color: { control: 'color', description: 'Couleur de la courbe et de la pastille.' },
    years: { control: 'object', description: 'Années, en abscisse.' },
    values: { control: 'object', description: 'Une valeur par année, ou null si elle manque.' },
    unit: { control: 'text', description: 'Unité affichée après la valeur.' },
  },
  args: {
    label: 'Prairies permanentes',
    color: getCultureColorByLabel('Prairies permanentes'),
    years: [2020, 2021, 2022, 2023, 2024],
    values: [742, 768, 790, 801, 812],
  } as SparklineCardProps,
}

export default meta

export const EnHausse = {}

export const EnBaisse = {
  args: {
    label: 'Tournesol',
    color: getCultureColorByLabel('Tournesol'),
    values: [120, 110, 104, 99, 96],
  },
}

export const AvecDonnéeManquante = {
  args: {
    values: [742, 768, null, 801, 812],
  },
}

export const ÉvolutionIncalculable = {
  args: {
    values: [null, null, null, null, 812],
  },
}

export const NomLong = {
  args: {
    label: 'Gel (surfaces gelées sans production)',
    color: getCultureColorByLabel('Gel (surfaces gelées sans production)'),
  },
}
