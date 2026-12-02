import { useRef } from 'react'
import type { Chart as ChartJS } from 'chart.js'

import SectionCard from '~/ui/SectionCard'
import { useExportGraph } from '~/hooks/use_export_graph'
import AacCommunesRepartition, {
  type AacCommunesRepartitionProps,
} from './aac-communes-repartition'

export type AacCommunesSectionProps = Pick<AacCommunesRepartitionProps, 'communes' | 'surface'>

/** Communes concernées par l'AAC, en fin d'onglet des données d'assolement. */
export default function AacCommunesSection({ communes, surface }: AacCommunesSectionProps) {
  const chartRef = useRef<ChartJS<'doughnut'> | undefined>(undefined)
  const handleExportGraph = useExportGraph(chartRef, 'repartition-communes.png', {
    showLegend: true,
  })

  return (
    <SectionCard title="Communes concernées">
      <AacCommunesRepartition
        communes={communes}
        surface={surface}
        ref={chartRef}
        onExport={handleExportGraph}
      />
    </SectionCard>
  )
}
