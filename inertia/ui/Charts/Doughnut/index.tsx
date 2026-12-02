import { forwardRef, useCallback, useEffect, useRef, useState, type ForwardedRef } from 'react'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut as ReactChartDoughnut } from 'react-chartjs-2'
import { createPortal } from 'react-dom'
import { fr } from '@codegouvfr/react-dsfr'
import tinycolor from 'tinycolor2'

ChartJS.register(ArcElement, Tooltip, Legend)

export type DoughnutProps = {
  chartItems: {
    data: number
    label: string
    backgroundColor: string
    tooltipValue?: number
  }[]
  legendSize?: 'sm' | 'md' | 'lg'
  legendSide?: 'top' | 'left' | 'bottom' | 'right'
  hideLegend?: boolean
  unit?: string
  segmentBorder?: boolean
  // Texte affiché au centre de l'anneau (à utiliser avec hideLegend, pour que le centre du
  // canvas soit celui de l'anneau)
  centerLabel?: { value: string; caption: string }
  activeIndex?: number | null
  onHoverIndex?: (index: number | null) => void
  formatValue?: (value: number) => string
}

const DIMMED_ALPHA = 0.35
// Couleur fixe, comme celles des segments, qui ne suit pas le mode sombre
const SEGMENT_SEPARATOR_COLOR = fr.colors.getHex({ isDark: false }).decisions.border.default.grey
  .default

type TooltipState = { x: number; y: number; index: number }

function setRef<T>(ref: ForwardedRef<T>, value: T) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

export default forwardRef<ChartJS<'doughnut'> | undefined, DoughnutProps>(function Doughnut(
  {
    chartItems,
    legendSize = 'md',
    legendSide,
    hideLegend = false,
    unit = '%',
    segmentBorder = false,
    centerLabel,
    activeIndex,
    onHoverIndex,
    formatValue,
  }: DoughnutProps,
  ref
) {
  const chartRef = useRef<ChartJS<'doughnut'> | undefined>(undefined)
  const setChartRef = useCallback(
    (instance: ChartJS<'doughnut', number[], string> | null | undefined) => {
      const chart = instance ?? undefined
      chartRef.current = chart
      setRef(ref, chart)
    },
    [ref]
  )
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const hasActiveIndex = activeIndex !== undefined
  const hasActive = activeIndex !== undefined && activeIndex !== null

  // Synchronise le segment survolé avec activeIndex, quand le survol vient de l'extérieur
  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !hasActiveIndex) return
    chart.setActiveElements(hasActive ? [{ datasetIndex: 0, index: activeIndex }] : [])
    chart.update()
  }, [activeIndex, chartItems])

  const hasTooltip = tooltip !== null
  useEffect(() => {
    if (!hasTooltip) return
    const hide = () => setTooltip(null)
    window.addEventListener('scroll', hide, { capture: true, once: true })
    return () => window.removeEventListener('scroll', hide, { capture: true })
  }, [hasTooltip])

  const legendSizeMap = {
    sm: { box: 15, font: 12 },
    md: { box: 25, font: 16 },
    lg: { box: 35, font: 20 },
  }

  const options = {
    maintainAspectRatio: false,
    responsive: true,
    ...(onHoverIndex && {
      onHover: (_event: unknown, elements: { index: number }[]) => {
        onHoverIndex(elements[0]?.index ?? null)
      },
    }),
    plugins: {
      legend: {
        display: !hideLegend,
        position: legendSide || ('right' as const),
        align: 'center' as const,
        fullSize: true,
        labels: {
          boxWidth: legendSizeMap[legendSize].box,
          boxHeight: legendSizeMap[legendSize].box,
          font: {
            size: legendSizeMap[legendSize].font,
          },
        },
      },

      // Info-bulle en HTML, rendue dans le body : dans le canvas ou dans le flux, elle était rognée
      tooltip: {
        enabled: false,
        external: ({
          chart,
          tooltip: chartTooltip,
        }: {
          chart: ChartJS
          tooltip: {
            opacity: number
            caretX: number
            caretY: number
            dataPoints?: { dataIndex: number }[]
          }
        }) => {
          const index = chartTooltip.dataPoints?.[0]?.dataIndex
          if (chartTooltip.opacity === 0 || index === undefined) {
            setTooltip(null)
            return
          }
          const rect = chart.canvas.getBoundingClientRect()
          const x = rect.left + chartTooltip.caretX
          const y = rect.top + chartTooltip.caretY
          setTooltip((previous) =>
            previous?.index === index && previous.x === x && previous.y === y
              ? previous
              : { x, y, index }
          )
        },
      },
    },
  }
  const colors =
    chartItems?.map(({ backgroundColor }, index) =>
      hasActive && index !== activeIndex
        ? tinycolor(backgroundColor).setAlpha(DIMMED_ALPHA).toRgbString()
        : backgroundColor
    ) || []
  const names = chartItems?.map(({ label }) => label) || []
  const total = chartItems?.reduce((sum, { data }) => sum + Math.max(0, data), 0) || 0
  const minVisible = total * 0.003
  const displayValues =
    chartItems?.map(({ data }) => (data > 0 && data < minVisible ? minVisible : data)) || []

  const data = {
    labels: names,
    datasets: [
      {
        data: displayValues,
        backgroundColor: colors,
        borderWidth: segmentBorder ? 1 : 0,
        ...(segmentBorder && {
          borderColor: SEGMENT_SEPARATOR_COLOR,
          hoverBorderColor: SEGMENT_SEPARATOR_COLOR,
        }),
        ...(hasActiveIndex && { hoverOffset: 6 }),
        devicePixelRatio: 2,
      },
    ],
  }

  const tooltipItem = tooltip ? chartItems[tooltip.index] : undefined
  const formatTooltipValue = (item: DoughnutProps['chartItems'][number]) => {
    const rawValue = item.tooltipValue ?? item.data
    const value = formatValue
      ? formatValue(rawValue)
      : new Intl.NumberFormat('fr-FR').format(rawValue)
    return `${value} ${unit}`
  }

  return (
    <div
      className="relative w-full h-full"
      onMouseLeave={() => {
        setTooltip(null)
        onHoverIndex?.(null)
      }}
    >
      <ReactChartDoughnut ref={setChartRef} data={data} options={options} />
      {centerLabel && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center"
          style={{ pointerEvents: 'none' }}
        >
          <span className="font-bold" style={{ fontSize: '20px', lineHeight: '28px' }}>
            {centerLabel.value}
          </span>
          <span
            className="fr-text--xs fr-mb-0"
            style={{ color: fr.colors.decisions.text.mention.grey.default }}
          >
            {centerLabel.caption}
          </span>
        </div>
      )}
      {tooltip &&
        tooltipItem &&
        createPortal(
          <div
            className="fr-px-3v fr-py-2v fixed flex flex-col"
            role="tooltip"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: 'translate(-50%, calc(-100% - 8px))',
              width: 'max-content',
              maxWidth: 260,
              zIndex: 1000,
              pointerEvents: 'none',
              backgroundColor: fr.colors.decisions.background.overlap.grey.default,
              border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
              boxShadow: 'var(--overlap-shadow)',
            }}
          >
            <span className="flex items-center gap-2 fr-text--sm fr-mb-0 font-bold">
              <span
                className="shrink-0"
                style={{ width: 10, height: 10, backgroundColor: tooltipItem.backgroundColor }}
                aria-hidden="true"
              />
              {tooltipItem.label}
            </span>
            <span className="fr-text--sm fr-mb-0">{formatTooltipValue(tooltipItem)}</span>
          </div>,
          document.body
        )}
    </div>
  )
})
