import type { Chart as ChartJS } from 'chart.js'
import type { RefObject } from 'react'

export type UseExportGraphOptions = {
  /** Force the chart's native legend to display in the exported image, even if hidden on screen. */
  showLegend?: boolean
}

type LegendPluginOptions = {
  display?: boolean
  position?: 'top' | 'left' | 'bottom' | 'right'
}

/**
 * Returns a handler that exports the chart referenced by `chartRef` as a PNG download.
 */
export function useExportGraph(
  chartRef: RefObject<ChartJS | undefined>,
  filename: string,
  { showLegend = false }: UseExportGraphOptions = {}
): () => void {
  return () => {
    const chart = chartRef.current
    if (!chart) return

    const legend = (chart.options?.plugins as { legend?: LegendPluginOptions } | undefined)?.legend
    const previousDisplay = legend?.display
    const originalWidth = chart.width
    const originalHeight = chart.height

    if (showLegend && legend) {
      legend.display = true

      // Passe 1 : on donne beaucoup de place au graphique pour que Chart.js dispose toute la
      // légende sans la rogner, puis on lit la place dont elle a eu besoin.
      const extraLegendLayoutSize = 2000
      chart.resize(originalWidth + extraLegendLayoutSize, originalHeight + extraLegendLayoutSize)
      chart.update('none')
      const {
        width: legendWidth = 0,
        height: legendBoxHeight = 0,
        columnSizes = [],
        options: legendOptions,
      } = (
        chart as {
          legend?: {
            width?: number
            height?: number
            columnSizes?: { height: number }[]
            options?: { labels?: { padding?: number } }
          }
        }
      ).legend ?? {}

      // Passe 2 : on redimensionne pour contenir le graphique et toute la légende.
      // Une légende latérale est limitée à la moitié de la largeur du canvas et en reçoit toute la
      // hauteur : sa hauteur utile est celle de ses colonnes.
      const isHorizontalLegend = legend.position === 'top' || legend.position === 'bottom'
      const legendHeight = isHorizontalLegend
        ? legendBoxHeight
        : Math.max(0, ...columnSizes.map((column) => column.height)) +
          (legendOptions?.labels?.padding ?? 0)
      const exportWidth = isHorizontalLegend
        ? originalWidth
        : Math.max(originalWidth, legendWidth) + legendWidth
      const exportHeight = isHorizontalLegend
        ? originalHeight + legendHeight
        : Math.max(originalHeight, legendHeight)

      chart.resize(exportWidth, exportHeight)
      chart.update('none')
    }

    const image = chart.toBase64Image('image/png')

    if (showLegend && legend) {
      legend.display = previousDisplay
      // Resize back to the exact original dimensions: the container has no fixed
      // height, so it stretched to match the taller canvas above, and a no-args
      // resize() would just re-measure that now-stretched container.
      chart.resize(originalWidth, originalHeight)
      chart.update('none')
    }

    const link = document.createElement('a')
    link.href = image
    link.download = filename

    link.click()
  }
}
