import { forwardRef, useMemo, useState } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { SegmentedControl } from '@codegouvfr/react-dsfr/SegmentedControl'
import DataVisualization from '@codegouvfr/react-dsfr/picto/DataVisualization'
import { orderBy } from 'lodash-es'

import EmptyPlaceholder from '~/ui/EmptyPlaceholder'
import ChartFrame from '~/ui/Charts/ChartFrame'
import { getCultureColorByLabel } from '~/functions/cultures_group'
import { formatHectares } from '~/functions/surface'
import AacRepartitionDoughnutTable, { type RepartitionItem } from './aac-repartition-doughnut-table'
import type { AacJson } from '#types/aac'

export type AacCulturesRepartitionProps = Pick<
  AacJson,
  'surface_agricole_ppe' | 'surface_agricole_ppr' | 'surface_agricole_utile'
> & {
  framed?: boolean
  onExport?: () => void
}

type SurfaceAgricoleTab = 'total' | 'ppe' | 'ppr'

const TAB_TEXTS: Record<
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

export default forwardRef<ChartJS<'doughnut'> | undefined, AacCulturesRepartitionProps>(
  function AacCulturesRepartition(
    {
      surface_agricole_ppe,
      surface_agricole_ppr,
      surface_agricole_utile,
      framed = true,
      onExport,
    }: AacCulturesRepartitionProps,
    ref
  ) {
    const [selectedTab, setSelectedTab] = useState<SurfaceAgricoleTab>('total')

    const items = useMemo((): RepartitionItem[] => {
      const sources = {
        total: surface_agricole_utile,
        ppe: surface_agricole_ppe,
        ppr: surface_agricole_ppr,
      }
      const source = sources[selectedTab]
      if (!source) return []

      const cultures = Object.entries(source).flatMap(([label, entry]) =>
        entry && entry.surface !== null && entry.SAU !== null
          ? [{ id: label, label, surface: entry.surface, color: getCultureColorByLabel(label) }]
          : []
      )
      return orderBy(cultures, 'surface', 'desc')
    }, [selectedTab, surface_agricole_ppe, surface_agricole_ppr, surface_agricole_utile])

    const total = items.reduce((sum, item) => sum + item.surface, 0)
    const texts = TAB_TEXTS[selectedTab]

    const repartition = (
      <AacRepartitionDoughnutTable
        ref={ref}
        items={items}
        total={total}
        labelColumn="Types de cultures"
        otherLabel={(count) => `Autres types (${count})`}
        countLabel={(count) => `${count} type${count > 1 ? 's' : ''} de cultures`}
        centerLabel={{ value: `${formatHectares(total)} ha`, caption: texts.caption }}
      />
    )

    const segment = (tab: SurfaceAgricoleTab) => ({
      label: TAB_TEXTS[tab].segment,
      nativeInputProps: {
        checked: selectedTab === tab,
        onChange: () => setSelectedTab(tab),
      },
    })

    return (
      <div className="flex flex-col gap-4">
        <SegmentedControl
          hideLegend
          segments={[segment('total'), segment('ppe'), segment('ppr')]}
        />

        {items.length === 0 ? (
          <EmptyPlaceholder
            label="Aucune donnée renseignée pour cette surface agricole."
            pictogram={DataVisualization}
          />
        ) : framed ? (
          <ChartFrame
            title={`${items[0].label} : ${Math.round((items[0].surface / total) * 100)} % ${texts.titleSuffix}`}
            subtitle={texts.subtitle}
            source="Source : RPG 2024"
            onExport={onExport}
            exportLabel="Télécharger le graphique"
          >
            {repartition}
          </ChartFrame>
        ) : (
          repartition
        )}
      </div>
    )
  }
)
