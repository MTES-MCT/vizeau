import Sparkline, { SparklineProps } from './index'
import { getCultureColorByLabel } from '~/functions/cultures_group'

const meta = {
  title: 'UI/Charts/Sparkline',
  component: Sparkline,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Mini-courbe d’évolution d’une surface en hectares, à sa propre échelle et sans axe vertical.',
      },
    },
  },
  argTypes: {
    label: { control: 'text', description: 'Nom de la série, lu par les lecteurs d’écran.' },
    color: { control: 'color', description: 'Couleur de la courbe.' },
    years: { control: 'object', description: 'Années, en abscisse.' },
    values: { control: 'object', description: 'Une surface par année.' },
  },
  args: {
    label: 'Prairies permanentes',
    color: getCultureColorByLabel('Prairies permanentes'),
    years: [2020, 2021, 2022, 2023, 2024],
    values: [742, 768, 790, 801, 812],
  } as SparklineProps,
}

export default meta

export const Défaut = {}
