import { SegmentedControl } from '@codegouvfr/react-dsfr/SegmentedControl'

import { radioSegment } from '~/functions/segmented_control'

import {
  CulturesDoughnutTable,
  CulturesRepartitionEmpty,
  TAB_TEXTS,
  useCulturesRepartition,
  type SurfaceAgricoleTab,
  type SurfacesAgricoles,
} from '../aac-id/aac-cultures-repartition'

export default function AacCulturesRepartitionCompact(surfaces: SurfacesAgricoles) {
  const { selectedTab, setSelectedTab, items, total } = useCulturesRepartition(surfaces)

  const segment = (tab: SurfaceAgricoleTab) => ({
    label: TAB_TEXTS[tab].segment,
    ...radioSegment(tab, selectedTab, setSelectedTab),
  })

  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        legend="Surface agricole"
        hideLegend
        segments={[segment('total'), segment('ppe'), segment('ppr')]}
      />
      {items.length === 0 ? (
        <CulturesRepartitionEmpty />
      ) : (
        <CulturesDoughnutTable items={items} total={total} tab={selectedTab} />
      )}
    </div>
  )
}
