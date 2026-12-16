import { fr } from '@codegouvfr/react-dsfr'
import EvolutiveChartLine, { EvolutiveChartLineProps } from './index.js'

const chartDataDefault = {
  labels: [2026, 2025, 2024, 2023, 2022, 2021, 2020],
  datasets: [
    {
      label: 'Dataset 1',
      data: [65, 59, 80, 81, 56, 55, 40],
      borderColor: 'rgba(75,192,192,1)',
      backgroundColor: 'rgba(75,192,192,1)',
    },
    {
      label: 'Dataset 2',
      data: [28, 48, 40, 19, 86, 27, 90],
      borderColor: 'rgba(153,102,255,1)',
      backgroundColor: 'rgba(153,102,255,1)',
    },
  ],
}

const chartDataDeuxAxes = {
  labels: [2026, 2025, 2024, 2023, 2022, 2021, 2020],
  datasets: [
    {
      label: 'Valeur gauche',
      data: [65, 59, 80, 81, 56, 55, 40],
      borderColor: 'rgba(75,192,192,1)',
      backgroundColor: 'rgba(75,192,192,1)',
      yAxisID: 'y',
    },
    {
      label: 'Valeur droite',
      data: [120, 110, 140, 130, 180, 170, 160],
      borderColor: 'rgba(153,102,255,1)',
      backgroundColor: 'rgba(153,102,255,1)',
      yAxisID: 'y1',
    },
  ],
}

const metaArgs: EvolutiveChartLineProps = {
  chartItems: chartDataDefault,
  legendSize: 'sm',
  xAxisLabel: 'Year',
  yAxisLabel: 'Value',
}

const meta = {
  title: 'UI/Charts/EvolutiveChartLine',
  component: EvolutiveChartLine,
  tags: ['autodocs'],
  argTypes: {
    chartItems: {
      control: 'object',
    },
    yAxisUnit: {
      control: 'text',
      description: "Unité affichée en gras en haut de l'axe des ordonnées.",
    },
  },
  args: metaArgs,
}

export default meta

export const Défaut = {}

export const DeuxAxes = {
  args: {
    ...metaArgs,
    chartItems: chartDataDeuxAxes,
    yAxisLabel: 'Valeur gauche',
    yAxisRightLabel: 'Valeur droite',
  },
}

const BIO_COLOR = fr.colors.getHex({ isDark: false }).options.greenBourgeon.sun425moon759.default

const chartDataBio = {
  labels: [2019, 2020, 2021, 2022, 2023, 2024],
  datasets: [
    {
      label: 'Agriculture bio',
      data: [1012, 1187, 1340, 1452, 1560, 1630],
      borderColor: BIO_COLOR,
      backgroundColor: BIO_COLOR,
    },
  ],
}

export const AvecUnitéSurAxe = {
  args: {
    chartItems: chartDataBio,
    unit: 'ha',
    yAxisUnit: 'ha',
  },
}
