import type { Chart as ChartJS } from 'chart.js'
import { useRef } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

import ResumeCard from '~/ui/ResumeCard'
import SectionCard from '~/ui/SectionCard'
import AacCulturesRepartition from './aac-cultures-repartition'
import AacCulturesEvolution from './aac-cultures-evolution'
import AacBioEvolution from './aac-bio-evolution'

import type { AacJson } from '#types/aac'
import { useExportGraph } from '~/hooks/use_export_graph'

export type AacAgricultureSectionProps = Pick<
  AacJson,
  | 'code'
  | 'surface_agricole_ppe'
  | 'surface_agricole_ppr'
  | 'surface_agricole_utile'
  | 'surface_agricole_bio'
  | 'communes'
  | 'culture_evolution'
>

function concatSurfaces(
  surfaces: Record<string, { surface: number | null } | null> | null | undefined
): number {
  if (!surfaces) return 0
  const total = Object.values(surfaces).reduce((acc, agr) => acc + (agr?.surface ?? 0), 0)
  return Number(total.toFixed(2))
}

export default function AacAgricultureSection({
  code,
  surface_agricole_utile,
  surface_agricole_bio,
  surface_agricole_ppr,
  surface_agricole_ppe,
  culture_evolution,
}: AacAgricultureSectionProps) {
  const culturesChartRef = useRef<ChartJS<'doughnut'> | undefined>(undefined)

  const handleExportCulturesGraph = useExportGraph(culturesChartRef, 'repartition-cultures.png', {
    showLegend: true,
  })

  return (
    <SectionCard title="Agriculture">
      <div className="flex flex-col gap-5">
        <div
          className="grid w-full gap-2"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}
        >
          <ResumeCard
            title="Agriculture utile (SAU)"
            value={concatSurfaces(surface_agricole_utile)}
            label="hectares"
            iconId="fr-icon-seedling-line"
            priority="secondary"
          />
          <ResumeCard
            title="Agriculture utile en PPE"
            value={concatSurfaces(surface_agricole_ppe)}
            label="hectares"
            iconId="fr-icon-seedling-line"
            priority="secondary"
          />
          <ResumeCard
            title="Agriculture utile en PPR"
            value={concatSurfaces(surface_agricole_ppr)}
            label="hectares"
            iconId="fr-icon-seedling-line"
            priority="secondary"
          />
          <ResumeCard
            title="Culture Bio"
            value={surface_agricole_bio?.surface.toFixed(2) ?? 0}
            label="hectares"
            iconId="fr-icon-leaf-line"
            priority="secondary"
            color={fr.colors.decisions.text.label.greenBourgeon.default}
          />
        </div>

        <AacCulturesRepartition
          surface_agricole_ppe={surface_agricole_ppe}
          surface_agricole_ppr={surface_agricole_ppr}
          surface_agricole_utile={surface_agricole_utile}
          ref={culturesChartRef}
          onExport={handleExportCulturesGraph}
        />

        <div id="evolution-cultures">
          <AacCulturesEvolution code={code} culture_evolution={culture_evolution} />
        </div>

        <AacBioEvolution surface_agricole_bio={surface_agricole_bio} />
      </div>
    </SectionCard>
  )
}
