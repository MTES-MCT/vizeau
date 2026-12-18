import { forwardRef, useMemo, useState } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { fr } from '@codegouvfr/react-dsfr'
import { Tabs } from '@codegouvfr/react-dsfr/Tabs'
import DataVisualization from '@codegouvfr/react-dsfr/picto/DataVisualization'
import { orderBy } from 'lodash-es'

import EmptyPlaceholder from '~/ui/EmptyPlaceholder'
import ChartFrame from '~/ui/Charts/ChartFrame'
import { getCultureColorByLabel } from '~/functions/cultures_group'
import { formatHectares } from '~/functions/surface'
import AacRepartitionDoughnutTable, { type RepartitionItem } from './aac-repartition-doughnut-table'
import type { AacJson } from '#types/aac'

export type SurfacesAgricoles = Pick<
  AacJson,
  'surface_agricole_ppe' | 'surface_agricole_ppr' | 'surface_agricole_utile'
>

export type SurfaceAgricoleTab = 'total' | 'ppe' | 'ppr'

export const TAB_TEXTS: Record<
  SurfaceAgricoleTab,
  { segment: string; titleSuffix: string; subtitle: string; caption: string }
> = {
  total: {
    segment: 'SAU totale',
    titleSuffix: 'de la SAU',
    subtitle: 'Répartition de la SAU totale par type de culture (hectares)',
    caption: "SAU de l'AAC",
  },
  ppe: {
    segment: 'SAU en PPE',
    titleSuffix: 'de la SAU en PPE',
    subtitle: 'Répartition de la SAU en PPE par type de culture (hectares)',
    caption: 'SAU en PPE',
  },
  ppr: {
    segment: 'SAU en PPR',
    titleSuffix: 'de la SAU en PPR',
    subtitle: 'Répartition de la SAU en PPR par type de culture (hectares)',
    caption: 'SAU en PPR',
  },
}

const SURFACE_AGRICOLE_TABS = Object.keys(TAB_TEXTS) as SurfaceAgricoleTab[]

export function useCulturesRepartition(surfaces: SurfacesAgricoles) {
  const [selectedTab, setSelectedTab] = useState<SurfaceAgricoleTab>('total')
  const { surface_agricole_utile, surface_agricole_ppe, surface_agricole_ppr } = surfaces

  const items = useMemo((): RepartitionItem[] => {
    const source = {
      total: surface_agricole_utile,
      ppe: surface_agricole_ppe,
      ppr: surface_agricole_ppr,
    }[selectedTab]
    if (!source) return []

    const cultures = Object.entries(source).flatMap(([label, entry]) =>
      entry && entry.surface !== null && entry.surface > 0 && entry.SAU !== null
        ? [{ id: label, label, surface: entry.surface, color: getCultureColorByLabel(label) }]
        : []
    )
    return orderBy(cultures, 'surface', 'desc')
  }, [selectedTab, surface_agricole_ppe, surface_agricole_ppr, surface_agricole_utile])

  const total = items.reduce((sum, item) => sum + item.surface, 0)

  return { selectedTab, setSelectedTab, items, total }
}

export function CulturesRepartitionEmpty() {
  return (
    <EmptyPlaceholder
      label="Aucune donnée renseignée pour cette surface agricole."
      pictogram={DataVisualization}
    />
  )
}

export const CulturesDoughnutTable = forwardRef<
  ChartJS<'doughnut'> | undefined,
  { items: RepartitionItem[]; total: number; tab: SurfaceAgricoleTab }
>(function CulturesDoughnutTable({ items, total, tab }, ref) {
  return (
    <AacRepartitionDoughnutTable
      ref={ref}
      items={items}
      total={total}
      labelColumn="Types de cultures"
      otherLabel={(count) => `Autres types (${count})`}
      countLabel={(count) => `${count} type${count > 1 ? 's' : ''} de cultures`}
      centerLabel={{ value: `${formatHectares(total)} ha`, caption: TAB_TEXTS[tab].caption }}
    />
  )
})

export type AacCulturesRepartitionProps = SurfacesAgricoles & {
  onExport?: () => void
}

export default forwardRef<ChartJS<'doughnut'> | undefined, AacCulturesRepartitionProps>(
  function AacCulturesRepartition({ onExport, ...surfaces }, ref) {
    const { selectedTab, setSelectedTab, items, total } = useCulturesRepartition(surfaces)
    const texts = TAB_TEXTS[selectedTab]

    return (
      <Tabs
        label="Surface agricole"
        selectedTabId={selectedTab}
        onTabChange={(tabId) => setSelectedTab(tabId as SurfaceAgricoleTab)}
        tabs={SURFACE_AGRICOLE_TABS.map((tab) => ({ tabId: tab, label: TAB_TEXTS[tab].segment }))}
        // Onglets en petite taille, comme le sélecteur de vue au-dessus : ce sont des
        // sous-onglets, ils ne doivent pas paraître plus importants que lui. La barre (ul)
        // impose sinon 48 px de haut, que les onglets remplissent
        className="[&>ul]:min-h-10!"
        classes={{
          tab: 'fr-text--xs fr-py-1v fr-px-3v min-h-8!',
          panel: 'fr-p-0',
        }}
      >
        <div
          className="fr-p-3v"
          style={{ backgroundColor: fr.colors.decisions.background.default.grey.default }}
        >
          {items.length === 0 ? (
            <CulturesRepartitionEmpty />
          ) : (
            <ChartFrame
              title={`${items[0].label} : ${Math.round((items[0].surface / total) * 100)} % ${texts.titleSuffix}`}
              subtitle={texts.subtitle}
              source="Source : RPG"
              onExport={onExport}
              exportLabel="Télécharger le graphique de répartition des cultures"
              bordered={false}
            >
              <CulturesDoughnutTable ref={ref} items={items} total={total} tab={selectedTab} />
            </ChartFrame>
          )}
        </div>
      </Tabs>
    )
  }
)
