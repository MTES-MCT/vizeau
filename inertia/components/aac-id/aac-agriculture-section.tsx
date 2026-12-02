import type { Chart as ChartJS } from 'chart.js'
import { useEffect, useRef, useState } from 'react'
import { SegmentedControl } from '@codegouvfr/react-dsfr/SegmentedControl'
import { fr } from '@codegouvfr/react-dsfr'
import { router } from '@inertiajs/react'

import ResumeCard from '~/ui/ResumeCard'
import SectionCard from '~/ui/SectionCard'
import AacCulturesRepartition from './aac-cultures-repartition'
import AacCulturesEvolution from './aac-cultures-evolution'
import AacBioEvolution from './aac-bio-evolution'

import type { AacJson } from '#types/aac'
import { useExportGraph } from '~/hooks/use_export_graph'
import { formatHectares } from '~/functions/surface'

export type AacAgricultureSectionProps = Pick<
  AacJson,
  | 'code'
  | 'surface_agricole_ppe'
  | 'surface_agricole_ppr'
  | 'surface_agricole_utile'
  | 'surface_agricole_bio'
  | 'culture_evolution'
>

type AgricultureView = 'repartition' | 'evolution' | 'bio'

// Ancre des liens vers la vue « Évolution types de cultures » (panneau latéral de la carte)
const EVOLUTION_ANCHOR = 'evolution-cultures'

function concatSurfaces(
  surfaces: Record<string, { surface: number | null } | null> | null | undefined
): number {
  if (!surfaces) return 0
  return Object.values(surfaces).reduce((acc, agr) => acc + (agr?.surface ?? 0), 0)
}

export default function AacAgricultureSection({
  code,
  surface_agricole_utile,
  surface_agricole_bio,
  surface_agricole_ppr,
  surface_agricole_ppe,
  culture_evolution,
}: AacAgricultureSectionProps) {
  const [view, setView] = useState<AgricultureView>('repartition')

  // Un lien vers l'ancre de l'évolution ouvre directement cette vue, y compris depuis la page
  // (visite Inertia ou simple ancre). Lu après le montage : le serveur (SSR) ne connaît pas le
  // hash de l'URL
  useEffect(() => {
    const openEvolutionFromHash = () => {
      if (window.location.hash.slice(1) === EVOLUTION_ANCHOR) setView('evolution')
    }
    openEvolutionFromHash()
    const removeNavigateListener = router.on('navigate', openEvolutionFromHash)
    window.addEventListener('hashchange', openEvolutionFromHash)
    return () => {
      removeNavigateListener()
      window.removeEventListener('hashchange', openEvolutionFromHash)
    }
  }, [])
  const culturesChartRef = useRef<ChartJS<'doughnut'> | undefined>(undefined)

  const handleExportCulturesGraph = useExportGraph(culturesChartRef, 'repartition-cultures.png', {
    showLegend: true,
  })

  const partBio = surface_agricole_bio?.part_bio

  return (
    <SectionCard title="Agriculture">
      <div className="flex flex-col gap-5">
        <div className="grid w-full gap-2 grid-cols-1 md:grid-cols-2">
          <ResumeCard
            title="Surface agricole utile (SAU)"
            value={formatHectares(concatSurfaces(surface_agricole_utile))}
            label="hectares"
            iconId="fr-icon-seedling-line"
            priority="secondary"
          />
          <ResumeCard
            title="Surface agricole utile en PPE"
            value={formatHectares(concatSurfaces(surface_agricole_ppe))}
            label="hectares"
            iconId="fr-icon-seedling-line"
            priority="secondary"
          />
          <ResumeCard
            title="Surface agricole utile en PPR"
            value={formatHectares(concatSurfaces(surface_agricole_ppr))}
            label="hectares"
            iconId="fr-icon-seedling-line"
            priority="secondary"
          />
          <ResumeCard
            title="Culture bio"
            value={formatHectares(surface_agricole_bio?.surface ?? 0)}
            label={
              partBio == null
                ? 'hectares'
                : `hectares · ${partBio.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % de la SAU`
            }
            iconId="fr-icon-leaf-line"
            priority="secondary"
            color={fr.colors.decisions.text.label.greenBourgeon.default}
          />
        </div>

        <div id={EVOLUTION_ANCHOR} className="flex flex-col gap-4">
          <SegmentedControl
            hideLegend
            segments={[
              {
                label: 'Répartition des cultures',
                iconId: 'fr-icon-seedling-line',
                nativeInputProps: {
                  checked: view === 'repartition',
                  onChange: () => setView('repartition'),
                },
              },
              {
                label: 'Évolution types de cultures',
                iconId: 'fr-icon-line-chart-line',
                nativeInputProps: {
                  checked: view === 'evolution',
                  onChange: () => setView('evolution'),
                },
              },
              {
                label: 'Évolution agriculture bio',
                iconId: 'fr-icon-leaf-line',
                nativeInputProps: {
                  checked: view === 'bio',
                  onChange: () => setView('bio'),
                },
              },
            ]}
          />

          {/* Une seule vue montée à la fois : chart.js mesure mal un graphique masqué */}
          {view === 'repartition' && (
            <AacCulturesRepartition
              surface_agricole_ppe={surface_agricole_ppe}
              surface_agricole_ppr={surface_agricole_ppr}
              surface_agricole_utile={surface_agricole_utile}
              ref={culturesChartRef}
              onExport={handleExportCulturesGraph}
            />
          )}
          {view === 'evolution' && (
            <AacCulturesEvolution code={code} culture_evolution={culture_evolution} />
          )}
          {view === 'bio' && <AacBioEvolution surface_agricole_bio={surface_agricole_bio} />}
        </div>
      </div>
    </SectionCard>
  )
}
