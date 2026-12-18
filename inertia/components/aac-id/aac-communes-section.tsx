import { useRef } from 'react'
import type { Chart as ChartJS } from 'chart.js'

import { useExportGraph } from '~/hooks/use_export_graph'
import SectionCard from '~/ui/SectionCard'
import AacCommunesRepartition, {
  type AacCommunesRepartitionProps,
} from './aac-communes-repartition'
import { TOP_COUNT } from './aac-repartition-doughnut-table'

export type AacCommunesSectionProps = Pick<AacCommunesRepartitionProps, 'communes' | 'surface'>

export default function AacCommunesSection({ communes, surface }: AacCommunesSectionProps) {
  const chartRef = useRef<ChartJS<'doughnut'> | undefined>(undefined)
  const handleExportGraph = useExportGraph(chartRef, 'repartition-communes.png', {
    showLegend: true,
  })

  return (
    <SectionCard
      title="Communes concernées"
      titleAs="h3"
      description={`Toutes les communes sont détaillées dans le tableau. Les ${TOP_COUNT} plus étendues ont une couleur dans le graphique, les autres sont regroupées en gris.`}
      actionIcon="fr-icon-download-line"
      handleAction={handleExportGraph}
      actionLabel="Exporter"
      bordered={false}
    >
      <AacCommunesRepartition communes={communes} surface={surface} ref={chartRef} />
    </SectionCard>
  )
}
