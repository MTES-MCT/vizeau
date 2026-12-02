import { useMemo } from 'react'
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

import TruncatedText from '~/ui/TruncatedText'
import ColorSwatch from '~/ui/ColorSwatch'
import { darkenColor } from '~/functions/colors'
import { formatHectares } from '~/functions/surface'
import {
  formatEvolution,
  getEvolutionColor,
  getEvolutionPercent,
  lastNonNullIndex,
} from '~/functions/evolution'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip)

export type SparklineCardProps = {
  label: string
  color: string
  years: number[]
  values: (number | null)[]
  unit?: string
}

const CHART_HEIGHT = 72

export default function SparklineCard({
  label,
  color,
  years,
  values,
  unit = 'ha',
}: SparklineCardProps) {
  const lastIndex = lastNonNullIndex(values)
  const evolution = getEvolutionPercent(values)
  const outlineColor = darkenColor(color)

  const data = useMemo(
    () => ({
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
          pointBorderColor: outlineColor,
          pointBorderWidth: 1,
        },
      ],
    }),
    [years, values, color, outlineColor, label]
  )

  const options = useMemo(
    (): ChartOptions<'line'> => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { left: 4, right: 4, top: 6 } },
      elements: { line: { tension: 0, borderCapStyle: 'round', borderJoinStyle: 'round' } },
      spanGaps: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          grid: { display: false },
          border: { color: fr.colors.decisions.border.default.grey.default },
          ticks: {
            autoSkip: false,
            maxRotation: 0,
            align: 'inner',
            font: { size: 11 },
            color: fr.colors.decisions.text.mention.grey.default,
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
            label: (context) => `${formatHectares(context.parsed.y ?? 0)} ${unit}`,
          },
        },
      },
    }),
    [years, unit]
  )

  return (
    <div
      className="fr-p-3v flex flex-col gap-1 min-w-0"
      style={{
        backgroundColor: fr.colors.decisions.background.default.grey.default,
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <ColorSwatch color={color} />
        <TruncatedText maxLines={1} className="fr-text--sm fr-mb-0 font-bold min-w-0">
          {label}
        </TruncatedText>
      </div>

      <div className="flex items-baseline gap-1">
        {lastIndex === -1 ? (
          <span className="fr-text--sm fr-mb-0">Aucune donnée</span>
        ) : (
          <>
            <span className="font-bold" style={{ fontSize: '18px', lineHeight: '26px' }}>
              {formatHectares(values[lastIndex] as number)}
            </span>
            <span
              className="fr-text--sm fr-mb-0"
              style={{ color: fr.colors.decisions.text.mention.grey.default }}
            >
              {unit} en {years[lastIndex]}
            </span>
          </>
        )}
        <span
          className="fr-text--sm fr-mb-0 fr-ml-auto font-bold"
          style={{ color: getEvolutionColor(evolution) }}
        >
          {formatEvolution(evolution)}
        </span>
      </div>

      {years.length > 1 && (
        <div style={{ height: CHART_HEIGHT }}>
          <Line data={data} options={options} aria-label={`Évolution de ${label}`} role="img" />
        </div>
      )}
    </div>
  )
}
