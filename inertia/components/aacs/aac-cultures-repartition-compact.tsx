import { SegmentedControl } from '@codegouvfr/react-dsfr/SegmentedControl'

import {
  CulturesDoughnutTable,
  CulturesRepartitionEmpty,
  SURFACE_AGRICOLE_TABS,
  TAB_TEXTS,
  useCulturesRepartition,
  type SurfacesAgricoles,
} from '../aac-id/aac-cultures-repartition'

export default function AacCulturesRepartitionCompact(surfaces: SurfacesAgricoles) {
  const { selectedTab, setSelectedTab, items, total } = useCulturesRepartition(surfaces)

  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        legend="Surface agricole"
        hideLegend
        segments={SURFACE_AGRICOLE_TABS.map((tab) => ({
          label: TAB_TEXTS[tab].segment,
          nativeInputProps: {
            checked: selectedTab === tab,
            onChange: () => setSelectedTab(tab),
          },
        }))}
      />
      {items.length === 0 ? (
        <CulturesRepartitionEmpty />
      ) : (
        <CulturesDoughnutTable items={items} total={total} tab={selectedTab} />
      )}
    </div>
  )
}
