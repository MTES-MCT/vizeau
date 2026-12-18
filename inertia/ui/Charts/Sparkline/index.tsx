import { fr } from '@codegouvfr/react-dsfr'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'

import { darkenColor } from '~/functions/colors'
import { formatHectares } from '~/functions/surface'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip)

const { decisions } = fr.colors.getHex({ isDark: false })

export type SparklineProps = {
  label: string
  color: string
  years: number[]
  values: number[]
}

export default function Sparkline({ label, color, years, values }: SparklineProps) {
  const data = {
    labels: years,
    datasets: [
      {
        label,
        data: values,
        borderColor: color,
        borderWidth: 2.6,
        pointRadius: 3.4,
        pointHoverRadius: 4.5,
        pointBackgroundColor: color,
        pointBorderColor: darkenColor(color),
        pointBorderWidth: 1,
      },
    ],
  }

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { left: 4, right: 4, top: 6 } },
    elements: { line: { borderCapStyle: 'round', borderJoinStyle: 'round' } },
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        grid: { display: false },
        border: { color: decisions.border.default.grey.default },
        ticks: {
          autoSkip: false,
          maxRotation: 0,
          align: 'inner',
          font: { size: 11 },
          color: decisions.text.mention.grey.default,
          callback: (_value, index, ticks) =>
            index === 0 || index === ticks.length - 1 ? String(years[index]) : '',
        },
      },
      y: { display: false, grace: '12%' },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        displayColors: false,
        backgroundColor: 'rgb(255, 255, 255)',
        titleColor: 'rgb(0, 0, 0)',
        bodyColor: 'rgb(0, 0, 0)',
        borderColor: 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        callbacks: {
          label: (context) => `${formatHectares(context.parsed.y ?? 0)} ha`,
        },
      },
    },
  }

  return (
    <div style={{ height: 72 }}>
      <Line data={data} options={options} aria-label={`Évolution de ${label}`} role="img" />
    </div>
  )
}
