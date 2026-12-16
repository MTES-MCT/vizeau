import { useMemo } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { useRef } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

import EvolutiveChartLine from '~/ui/Charts/EvolutiveChartLine'
import ResumeCard from '~/ui/ResumeCard'
import SectionCard from '~/ui/SectionCard'
import SmallSection from '~/ui/SmallSection'
import AacCulturesRepartition from './aac-cultures-repartition'
import AacCulturesEvolution from './aac-cultures-evolution'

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
  const bioEvolutionChartRef = useRef<ChartJS<'line'> | undefined>(undefined)

  const handleExportCulturesGraph = useExportGraph(culturesChartRef, 'repartition-cultures.png', {
    showLegend: true,
  })
  const handleExportBioEvolutionGraph = useExportGraph(
    bioEvolutionChartRef,
    'evolution-agriculture-bio.png'
  )

  const bioEvolutiveChartData = useMemo(() => {
    const sorted = [...(surface_agricole_bio?.evolution ?? [])].sort((a, b) => a.annee - b.annee)

    return {
      labels: sorted.map((entry) => entry.annee),
      datasets: [
        {
          label: 'Agriculture Bio',
          data: sorted.map((entry) => entry.surface),
          borderColor: '#447049',
          backgroundColor: '#447049',
        },
      ],
    }
  }, [surface_agricole_bio])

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

        {bioEvolutiveChartData.labels.length > 0 && (
          <SmallSection
            title="Évolution de l'agriculture biologique"
            iconId="fr-icon-leaf-line"
            priority="secondary"
            actionLabel="Exporter le graphique"
            actionIcon="fr-icon-download-line"
            handleAction={handleExportBioEvolutionGraph}
            hasBorder
          >
            <EvolutiveChartLine
              ref={bioEvolutionChartRef}
              unit="ha"
              chartItems={bioEvolutiveChartData}
              legendSize="sm"
            />
          </SmallSection>
        )}
      </div>
    </SectionCard>
  )
}
