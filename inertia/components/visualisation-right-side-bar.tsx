import SmallSection from '~/ui/SmallSection'
import CulturesFilters, { areAllCulturesVisible, getCulturesItems } from './cultures-filters'
import MapLayerFilters from './map-layer-filters'

function getVisibiliteAction(isVisible: boolean, setVisible: (visible: boolean) => void) {
  return {
    actionIcon: isVisible ? 'fr-icon-eye-off-line' : 'fr-icon-eye-line',
    actionLabel: isVisible ? 'Tout masquer' : 'Tout afficher',
    handleAction: () => setVisible(!isVisible),
  }
}

export default function VisualisationRightSideBar({
  showParcelles = true,
  showAac = true,
  showPpe = false,
  showPpr = false,
  showCommunes = false,
  showBioOnly = false,
  showSage = false,
  setShowParcelles = (_update: boolean | ((prev: boolean) => boolean)) => {},
  setShowAac = (_update: boolean | ((prev: boolean) => boolean)) => {},
  setShowPpe = (_update: boolean | ((prev: boolean) => boolean)) => {},
  setShowPpr = (_update: boolean | ((prev: boolean) => boolean)) => {},
  setShowCommunes = (_update: boolean | ((prev: boolean) => boolean)) => {},
  setShowBioOnly = (_update: boolean | ((prev: boolean) => boolean)) => {},
  setShowSage = (_update: boolean | ((prev: boolean) => boolean)) => {},
  canSwitchToBioOnly = true,
  parcellesZoomDisabled = false,
  visibleCultures,
  onToggleCulture,
  onSetAllCulturesVisible,
  culturesInViewport = null,
}: {
  showParcelles?: boolean
  showAac?: boolean
  showPpe?: boolean
  showPpr?: boolean
  showCommunes?: boolean
  showBioOnly?: boolean
  showSage?: boolean
  setShowParcelles?: (update: boolean | ((prev: boolean) => boolean)) => void
  setShowAac?: (update: boolean | ((prev: boolean) => boolean)) => void
  setShowPpe?: (update: boolean | ((prev: boolean) => boolean)) => void
  setShowPpr?: (update: boolean | ((prev: boolean) => boolean)) => void
  setShowCommunes?: (update: boolean | ((prev: boolean) => boolean)) => void
  setShowBioOnly?: (update: boolean | ((prev: boolean) => boolean)) => void
  setShowSage?: (update: boolean | ((prev: boolean) => boolean)) => void
  canSwitchToBioOnly?: boolean
  parcellesZoomDisabled?: boolean
  visibleCultures?: string[]
  onToggleCulture?: (code: string) => void
  onSetAllCulturesVisible?: (visible: boolean) => void
  culturesInViewport?: string[] | null
}) {
  return (
    <div className="flex flex-col gap-2 fr-p-1w">
      <SmallSection
        title="Couches cartographiques"
        iconId="fr-icon-stack-line"
        hasBorder
        priority="secondary"
      >
        <MapLayerFilters
          showParcelles={showParcelles}
          setShowParcelles={setShowParcelles}
          showAac={showAac}
          setShowAac={setShowAac}
          showPpe={showPpe}
          setShowPpe={setShowPpe}
          showPpr={showPpr}
          setShowPpr={setShowPpr}
          showCommunes={showCommunes}
          setShowCommunes={setShowCommunes}
          showBioOnly={showBioOnly}
          setShowBioOnly={setShowBioOnly}
          showSage={showSage}
          setShowSage={setShowSage}
          canSwitchToBioOnly={canSwitchToBioOnly}
          parcellesZoomDisabled={parcellesZoomDisabled}
        />
      </SmallSection>

      <SmallSection
        title="Type de cultures"
        iconId="fr-icon-seedling-line"
        priority="secondary"
        hasBorder
        {...(visibleCultures &&
          onSetAllCulturesVisible &&
          getCulturesItems(culturesInViewport).length > 0 &&
          getVisibiliteAction(
            areAllCulturesVisible(visibleCultures, culturesInViewport),
            onSetAllCulturesVisible
          ))}
      >
        {visibleCultures && onToggleCulture && onSetAllCulturesVisible && (
          <CulturesFilters
            visibleCultures={visibleCultures}
            culturesInViewport={culturesInViewport}
            onToggleCulture={onToggleCulture}
          />
        )}
      </SmallSection>
    </div>
  )
}
