import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  type Plugin,
} from 'chart.js'
import { forwardRef, useMemo } from 'react'
import { Line } from 'react-chartjs-2'
import { fr } from '@codegouvfr/react-dsfr'
import { darkenColor } from '~/functions/colors'

export type EvolutiveChartLineProps = {
  chartItems: {
    labels: number[]
    datasets: {
      label: string
      data: number[]
      borderColor: string
      backgroundColor: string
      yAxisID?: 'y' | 'y1'
    }[]
  }
  legendSize?: 'sm' | 'md' | 'lg'
  xAxisLabel?: string
  yAxisLabel?: string
  yAxisRightLabel?: string
  unit?: string
  chartHeight?: number
  yAxisUnit?: string
  yMin?: number
  pointBorder?: boolean
}

const Y_AXIS_UNIT_HEIGHT = 20

function yAxisUnitPlugin(unit: string): Plugin<'line'> {
  return {
    id: 'yAxisUnit',
    afterDraw: (chart) => {
      const scale = chart.scales.y
      if (!scale) return
      const { ctx } = chart
      ctx.save()
      ctx.font = 'bold 12px Marianne, arial, sans-serif'
      ctx.fillStyle = fr.colors.getHex({ isDark: false }).decisions.text.title.grey.default
      ctx.textAlign = 'right'
      ctx.textBaseline = 'top'
      ctx.fillText(unit, scale.right - 4, 0)
      ctx.restore()
    },
  }
}

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

const EvolutiveChartLine = forwardRef<ChartJS<'line'> | undefined, EvolutiveChartLineProps>(
  function EvolutiveChartLine(
    {
      chartItems,
      legendSize = 'sm',
      xAxisLabel = '',
      yAxisLabel = '',
      yAxisRightLabel = '',
      unit = '%',
      chartHeight,
      yAxisUnit,
      yMin,
      pointBorder = false,
    },
    ref
  ) {
    const legendSizeMap = {
      sm: { box: 15, font: 12 },
      md: { box: 20, font: 16 },
      lg: { box: 25, font: 20 },
    }

    const displayedChartItems = useMemo(() => {
      if (!pointBorder) return chartItems
      return {
        labels: chartItems.labels,
        datasets: chartItems.datasets.map((dataset) => ({
          ...dataset,
          borderWidth: 3,
          pointRadius: 3.6,
          pointBackgroundColor: dataset.borderColor,
          pointBorderColor: darkenColor(dataset.borderColor),
          pointBorderWidth: 1,
        })),
      }
    }, [chartItems, pointBorder])
    const plugins = useMemo(() => (yAxisUnit ? [yAxisUnitPlugin(yAxisUnit)] : []), [yAxisUnit])

    const hasRightAxis = chartItems.datasets.some((ds) => ds.yAxisID === 'y1')
    const computedChartHeight =
      chartHeight ?? Math.min(Math.max(320, 240 + chartItems.datasets.length * 24), 700)

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      ...(yAxisUnit && { layout: { padding: { top: Y_AXIS_UNIT_HEIGHT } } }),
      scales: {
        x: {
          ...(xAxisLabel
            ? {
                title: {
                  display: true,
                  text: xAxisLabel,
                  font: { size: 16, weight: 'bold' as const },
                },
              }
            : {}),
        },
        y: {
          type: 'linear' as const,
          position: 'left' as const,
          ...(yMin !== undefined && { min: yMin }),
          ...(yAxisLabel
            ? {
                title: {
                  display: true,
                  text: yAxisLabel,
                  font: { size: 16, weight: 'bold' as const },
                },
              }
            : {}),
        },
        ...(hasRightAxis
          ? {
              y1: {
                type: 'linear' as const,
                position: 'right' as const,
                grid: { drawOnChartArea: false },
                ...(yAxisRightLabel
                  ? {
                      title: {
                        display: true,
                        text: yAxisRightLabel,
                        font: { size: 16, weight: 'bold' as const },
                      },
                    }
                  : {}),
              },
            }
          : {}),
      },
      plugins: {
        legend: {
          display: true,
          position: 'bottom' as const,
          responsive: true,
          align: 'start' as const,
          labels: {
            boxWidth: legendSizeMap[legendSize].box,
            boxHeight: legendSizeMap[legendSize].box,
            font: {
              size: legendSizeMap[legendSize].font,
            },
          },
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const datasetLabel = context?.dataset?.label ?? ''
              const value = context?.formattedValue ?? ''
              const unitSuffix = unit ? ` ${unit}` : ''
              if (datasetLabel) {
                return `${datasetLabel}: ${value}${unitSuffix}`
              }
              return `${value}${unitSuffix}`
            },
          },
          backgroundColor: 'rgb(255, 255, 255)',
          titleColor: 'rgb(0, 0, 0)',
          bodyColor: 'rgb(0, 0, 0)',
          titleFont: {
            size: 16,
          },
          bodyFont: {
            size: 14,
          },
          padding: 10,
          titleMarginBottom: 10,
          borderColor: 'rgba(0, 0, 0, 0.1)',
          borderWidth: 1,
        },
      },
    }

    return (
      <div style={{ height: `${computedChartHeight}px` }}>
        <Line ref={ref} options={options} data={displayedChartItems} plugins={plugins} />
      </div>
    )
  }
)

EvolutiveChartLine.displayName = 'EvolutiveChartLine'

export default EvolutiveChartLine
