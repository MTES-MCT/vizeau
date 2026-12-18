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

  const listedCount = Object.keys(communes.communes).length
  const description = [
    listedCount > TOP_COUNT &&
      `Les ${TOP_COUNT} communes les plus étendues ont une couleur dans le graphique, les autres sont regroupées en gris.`,
    communes.nb_communes > listedCount &&
      `Les données détaillent ${listedCount} des ${communes.nb_communes} communes de l'AAC.`,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <SectionCard
      title="Communes concernées"
      titleAs="h3"
      description={description || undefined}
      actionIcon="fr-icon-download-line"
      handleAction={handleExportGraph}
      actionLabel="Télécharger le graphique des communes"
      bordered={false}
    >
      <AacCommunesRepartition communes={communes} surface={surface} ref={chartRef} />
    </SectionCard>
  )
}
