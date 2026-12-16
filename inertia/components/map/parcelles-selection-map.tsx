import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ScaleControl } from 'maplibre-gl'
import type { LngLatBounds, Map as MaplibreMap, MapLayerMouseEvent } from 'maplibre-gl'
import { usePage } from '@inertiajs/react'
import { FRANCE_METROPOLITAINE_BOUNDS, getCentroid, zoomOnBbox, zoomOnPoint } from '~/functions/map'
import type { AacEmprise, Bbox, InitialMapView } from '~/functions/map_focus'
import { getCulturesInViewport, type MapDesiredState } from '~/functions/map_reconciler'
import { GROUPES_CULTURAUX } from '~/functions/cultures_group'
import { useMap } from '~/hooks/use_map'
import { useMapReconciler } from '~/hooks/use_map_reconciler'
import MapErrorBoundary from './map-error-boundary'
import MillesimeSelect from './millesime-select'
import ParcelleHoverBand, { type HoveredParcelleStatus } from './parcelle-hover-band'
import { BASE_MAPS, BASE_MAP_OPTIONS, type BaseMapId } from './styles/base_maps'
import {
  getFocusGlowPaint,
  PARCELLES_FILL_LAYER_ID,
  PARCELLES_FOCUS_GLOW_LAYER_ID,
  PARCELLES_MIN_ZOOM,
  PARCELLES_PROBE_LAYER_ID,
  type ParcelleAgricole,
  readParcelleAgricole,
} from './styles/parcelles-agricoles'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Select } from '@codegouvfr/react-dsfr/Select'
import Loader from '~/ui/Loader'
import { fr } from '@codegouvfr/react-dsfr'

export type { AacEmprise, Bbox } from '~/functions/map_focus'

export type ParcellesMapLayers = {
  showParcelles: boolean
  showAac: boolean
  showPpe: boolean
  showPpr: boolean
  showCommunes: boolean
  showSage: boolean
  visibleCultures: string[]
  /** Cultures présentes dans la zone visible, `null` quand les parcelles n'y sont pas affichées. */
  onCulturesInViewportChange?: (cultureCodes: string[] | null, bounds: LngLatBounds) => void
  onZoomChange?: (zoom: number) => void
}

export const DEFAULT_LAYERS: ParcellesMapLayers = {
  showParcelles: true,
  showAac: false,
  showPpe: false,
  showPpr: false,
  showCommunes: false,
  showSage: false,
  visibleCultures: Object.keys(GROUPES_CULTURAUX),
}

const BOUNDS_PADDING = 40
/** Zoom sur une parcelle mise en avant : la mise en avant cesse dès qu'on dézoome en deçà. */
const FOCUS_ZOOM = 15
/** Durée d'une pulsation du halo de la parcelle mise en avant, en millisecondes. */
const FOCUS_PULSE_PERIOD = 1600
/** Nombre de pulsations avant que le halo se fige, pour ne pas redessiner la carte sans fin. */
const FOCUS_PULSE_COUNT = 3
/** Attente maximale des tuiles d'un point cherché par ses coordonnées, en millisecondes. */
const FIND_TIMEOUT_MS = 15_000

// `idle` ne vient qu'une fois le déplacement fini et les tuiles chargées. Le rendu forcé garantit
// qu'il vienne même si la caméra n'a pas bougé.
function waitForIdle(map: MaplibreMap) {
  return new Promise<void>((resolve, reject) => {
    const onIdle = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      map.off('idle', onIdle)
      reject(new Error('Les parcelles ne se sont pas chargées à temps'))
    }, FIND_TIMEOUT_MS)
    map.once('idle', onIdle)
    map.triggerRepaint()
  })
}

/*
 * Cadre une emprise sans descendre sous le zoom d'affichage des parcelles : une emprise trop
 * étendue est alors centrée, quitte à en couper les bords (les AAC mises en valeur restent
 * repérables à leur fond coloré).
 */
function fitBboxShowingParcelles(map: MaplibreMap, bbox: Bbox, duration: number) {
  zoomOnBbox(map, bbox, { padding: BOUNDS_PADDING, minZoom: PARCELLES_MIN_ZOOM, duration })
}

const EMPTY_IDS: string[] = []

export type SelectedParcelle = {
  rpgId: string
  surface: number | null
  cultureCode: string | null
  centroid: { x: number; y: number } | undefined
}

type ParcellesSelectionMapProps = {
  pmtilesUrl: string
  millesime: string
  selectedParcelleIds: string[]
  unavailableParcelleIds?: string[]
  /** Sans ce callback, la carte est en lecture seule : les parcelles ne sont pas cliquables. */
  onParcelleToggle?: (parcelle: SelectedParcelle) => void
  handleMillesimeChange: (newMillesime: string) => void
  /** AAC sur lesquelles centrer la carte : un sélecteur s'affiche s'il y en a plusieurs. */
  aacs?: AacEmprise[]
  /** Vue à l'ouverture de la carte (voir `pickInitialMapView`), à défaut la France entière. */
  initialView?: InitialMapView
  /** Codes des AAC mises en valeur par un fond coloré. */
  highlightedAacCodes?: string[]
  /**
   * Parcelle entourée d'un halo sans déplacer la carte, par exemple celle dont la fiche est
   * ouverte. Le halo de `focusParcelle` passe devant.
   */
  markedParcelleId?: string | null
  /**
   * Groupe ciblé, par exemple les parcelles d'un PACAGE : entourées d'un halo, elles sont seules à
   * garder la couleur de la sélection, et le bandeau au-dessus de la carte le décrit.
   */
  targetedGroup?: TargetedGroup | null
  layers?: ParcellesMapLayers
  baseMap?: BaseMapId
  onBaseMapChange?: (baseMap: BaseMapId) => void
  /** Masque le sélecteur de fond de carte, par exemple dans un aperçu. */
  hideBaseMapSelect?: boolean
  /**
   * Masque le sélecteur de millésime, quand l'écran appelant l'affiche ailleurs. Sans fond de carte
   * ni millésime, l'en-tête disparaît et le zoom sur une AAC flotte sur la carte.
   */
  hideMillesimeSelect?: boolean
}

export type TargetedGroup = {
  label: string
  parcelleIds: string[]
  onClear: () => void
}

export type ParcellesSelectionMapHandle = {
  /** Zoome sur la parcelle et l'entoure d'un halo, jusqu'à ce qu'elle sorte du cadre. */
  focusParcelle: (parcelle: SelectedParcelle) => void
  /** Cadre les parcelles, sans s'en approcher plus que pour une parcelle mise en avant. */
  fitParcelles: (parcelles: SelectedParcelle[]) => void
  getBounds: () => Bbox | undefined
  /**
   * Centre la carte sur le point, attend que ses parcelles soient chargées et renvoie celle qui le
   * contient. S'il n'y en a pas, la carte revient à son cadrage précédent et renvoie `null`.
   * Rejetée si la carte ne peut pas répondre.
   */
  findParcelleAt: (point: { x: number; y: number }) => Promise<SelectedParcelle | null>
}

const ParcellesSelectionMapContent = forwardRef<
  ParcellesSelectionMapHandle,
  ParcellesSelectionMapProps
>(function ParcellesSelectionMap(
  {
    pmtilesUrl,
    millesime,
    selectedParcelleIds,
    unavailableParcelleIds = EMPTY_IDS,
    onParcelleToggle,
    handleMillesimeChange,
    aacs = [],
    initialView,
    highlightedAacCodes = EMPTY_IDS,
    markedParcelleId = null,
    targetedGroup = null,
    layers = DEFAULT_LAYERS,
    baseMap: baseMapProp,
    onBaseMapChange,
    hideBaseMapSelect = false,
    hideMillesimeSelect = false,
  }: ParcellesSelectionMapProps,
  ref: React.Ref<ParcellesSelectionMapHandle>
) {
  const [isMapLoading, setIsMapLoading] = useState(true)
  const pendingFindsRef = useRef(0)
  const [isFinding, setIsFinding] = useState(false)
  const [localBaseMap, setLocalBaseMap] = useState<BaseMapId>(baseMapProp ?? 'vector')
  const baseMap = baseMapProp ?? localBaseMap
  const currentBaseMapRef = useRef(baseMap)
  // Le sélecteur ne nomme une AAC que tant que l'utilisateur n'a pas déplacé la carte
  const [displayedAacId, setDisplayedAacId] = useState(initialView?.aacId ?? '')
  const unavailableParcelleIdsRef = useRef<string[]>(unavailableParcelleIds)
  const layersRef = useRef(layers)
  const isReadOnly = !onParcelleToggle
  const culturesInViewportPendingRef = useRef(true)
  // Parcelle sous le pointeur, décrite dans le bandeau au-dessus de la carte
  const [hoveredParcelle, setHoveredParcelle] = useState<ParcelleAgricole | null>(null)
  const [focusedParcelleId, setFocusedParcelleId] = useState<string | null>(null)
  const haloParcelleId = focusedParcelleId ?? markedParcelleId
  // Lu par l'écouteur `moveend`, posé une fois pour toutes à la création de la carte
  const focusedCentroidRef = useRef<[number, number] | null>(null)

  unavailableParcelleIdsRef.current = unavailableParcelleIds
  layersRef.current = layers

  const clearFocus = () => {
    focusedCentroidRef.current = null
    setFocusedParcelleId(null)
  }

  const { mapContainerRef, mapRef, map } = useMap(
    {
      style: BASE_MAPS[baseMap].style,
      bounds: initialView?.bbox ?? FRANCE_METROPOLITAINE_BOUNDS,
      fitBoundsOptions: { padding: BOUNDS_PADDING },
      maxZoom: 17.5,
      trackResize: true,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      touchZoomRotate: false,
    },
    (createdMap) => {
      if (initialView?.bbox) {
        fitBboxShowingParcelles(createdMap, initialView.bbox, 0)
      }

      createdMap.on('load', () => {
        createdMap.addControl(new ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left')
        layersRef.current.onZoomChange?.(createdMap.getZoom())
        setIsMapLoading(false)
      })

      // Ensures the map is not blocked in loading state after any loading event
      createdMap.on('idle', () => {
        setIsMapLoading(false)
        if (culturesInViewportPendingRef.current) {
          culturesInViewportPendingRef.current = false
          layersRef.current.onCulturesInViewportChange?.(
            getCulturesInViewport(createdMap),
            createdMap.getBounds()
          )
        }
      })

      createdMap.on('zoomend', () => layersRef.current.onZoomChange?.(createdMap.getZoom()))
      createdMap.on('moveend', () => {
        culturesInViewportPendingRef.current = true
        const focusedCentroid = focusedCentroidRef.current
        if (
          focusedCentroid &&
          (createdMap.getZoom() < FOCUS_ZOOM - 0.01 ||
            !createdMap.getBounds().contains(focusedCentroid))
        ) {
          clearFocus()
        }
      })
      // Seuls les déplacements de l'utilisateur portent un `originalEvent`, pas les zooms programmés
      createdMap.on('movestart', (event) => {
        if (event.originalEvent) setDisplayedAacId('')
      })
    }
  )

  const { rpgPmtilesUrl } = usePage().props

  const desiredMapState: MapDesiredState = useMemo(
    () => ({
      pmtilesUrl,
      rpgPmtilesUrl,
      millesime,
      showParcelles: layers.showParcelles,
      showAac: layers.showAac,
      showPpe: layers.showPpe,
      showPpr: layers.showPpr,
      showCommunes: layers.showCommunes,
      showSage: layers.showSage,
      // Les parcelles non bio doivent rester cliquables pendant la sélection
      showBioOnly: false,
      visibleCultures: layers.visibleCultures,
      // Le reste de la sélection s'efface derrière le groupe ciblé. Seules ses parcelles
      // sélectionnées en gardent la couleur : celles d'un groupe de parcelles retirées n'ont que
      // le halo.
      highlightedParcelleIds: targetedGroup
        ? selectedParcelleIds.filter((rpgId) => targetedGroup.parcelleIds.includes(rpgId))
        : selectedParcelleIds,
      hoveredParcelleIds: EMPTY_IDS,
      unavailableParcelleIds,
      focusedParcelleId: haloParcelleId,
      groupParcelleIds: targetedGroup?.parcelleIds ?? EMPTY_IDS,
      highlightedAacCodes,
    }),
    [
      pmtilesUrl,
      rpgPmtilesUrl,
      millesime,
      layers,
      selectedParcelleIds,
      unavailableParcelleIds,
      haloParcelleId,
      targetedGroup?.parcelleIds,
      highlightedAacCodes,
    ]
  )
  const reconcileMapState = useMapReconciler(map, desiredMapState)

  // `setStyle` retire sans événement les couches ajoutées : il faut relancer la réconciliation
  useEffect(() => {
    const currentMap = mapRef.current
    if (!currentMap || baseMap === currentBaseMapRef.current) return

    const center = currentMap.getCenter()
    const zoom = currentMap.getZoom()
    const restoreCamera = () => {
      currentMap.setCenter(center)
      currentMap.setZoom(zoom)
    }

    currentBaseMapRef.current = baseMap
    currentMap.once('style.load', restoreCamera)
    currentMap.setStyle(BASE_MAPS[baseMap].style)
    restoreCamera()
    reconcileMapState()

    return () => {
      currentMap.off('style.load', restoreCamera)
    }
  }, [baseMap, reconcileMapState])

  // Fait pulser le halo de la parcelle mise en avant, sauf si l'utilisateur limite les animations
  useEffect(() => {
    if (!map || !haloParcelleId) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const applyGlow = (phase: number) => {
      if (!map.getLayer(PARCELLES_FOCUS_GLOW_LAYER_ID)) return
      const paint = getFocusGlowPaint(phase)
      map.setPaintProperty(PARCELLES_FOCUS_GLOW_LAYER_ID, 'line-width', paint['line-width'])
      map.setPaintProperty(PARCELLES_FOCUS_GLOW_LAYER_ID, 'line-blur', paint['line-blur'])
      map.setPaintProperty(PARCELLES_FOCUS_GLOW_LAYER_ID, 'line-opacity', paint['line-opacity'])
    }

    let start: number | null = null
    let frame = requestAnimationFrame(function pulse(time) {
      start ??= time
      const elapsed = time - start
      if (elapsed >= FOCUS_PULSE_COUNT * FOCUS_PULSE_PERIOD) {
        // Figé au repos, halo resserré, comme à la création de la couche
        applyGlow(0)
        return
      }
      // Le halo s'étale puis se resserre, sans à-coup entre deux pulsations
      applyGlow((1 - Math.cos((2 * Math.PI * elapsed) / FOCUS_PULSE_PERIOD)) / 2)
      frame = requestAnimationFrame(pulse)
    })

    return () => cancelAnimationFrame(frame)
  }, [map, haloParcelleId])

  useEffect(() => {
    setHoveredParcelle(null)
    culturesInViewportPendingRef.current = true
    // Les identifiants des parcelles changent d'un millésime à l'autre
    clearFocus()
  }, [millesime])

  const handleParcelleMouseMove = useCallback(
    (e: MapLayerMouseEvent) => {
      if (!mapRef.current) return
      const feature = e.features?.[0]
      const parcelle = feature ? readParcelleAgricole(feature) : null
      if (!parcelle) return
      // Même parcelle : rien ne change, pas de rendu
      setHoveredParcelle((previous) => (previous?.rpgId === parcelle.rpgId ? previous : parcelle))
      if (!isReadOnly) {
        const isUnavailable = unavailableParcelleIdsRef.current.includes(parcelle.rpgId)
        mapRef.current.getCanvas().style.cursor = isUnavailable ? 'not-allowed' : 'pointer'
      }
    },
    [isReadOnly]
  )

  const handleParcelleMouseLeave = useCallback(() => {
    if (!mapRef.current) return
    mapRef.current.getCanvas().style.cursor = ''
    setHoveredParcelle(null)
  }, [])

  const handleParcelleClick = useCallback(
    (e: MapLayerMouseEvent) => {
      const feature = e.features?.[0]
      const parcelle = feature ? readParcelleAgricole(feature) : null
      if (!onParcelleToggle || !feature || !parcelle) return

      if (unavailableParcelleIdsRef.current.includes(parcelle.rpgId)) return

      const centroid = getCentroid(feature.geometry)
      onParcelleToggle({
        rpgId: parcelle.rpgId,
        surface: parcelle.surface,
        cultureCode: parcelle.cultureCode,
        centroid,
      })

      // La sélection se modifie sur la carte : la mise en avant masquerait le résultat du clic
      clearFocus()

      // La carte se centre sur la parcelle cliquée, et s'en rapproche si elle est vue de loin
      if (mapRef.current) {
        zoomOnPoint(mapRef.current, centroid ? [centroid.x, centroid.y] : e.lngLat, FOCUS_ZOOM)
      }
    },
    [onParcelleToggle]
  )

  useImperativeHandle(ref, () => ({
    focusParcelle({ rpgId, centroid }: SelectedParcelle) {
      if (!mapRef.current || !centroid) return
      const center: [number, number] = [centroid.x, centroid.y]
      // Le zoom interrompt un éventuel déplacement en cours, dont le `moveend` lèverait sinon le
      // nouveau focus : celui-ci n'est posé qu'une fois le zoom lancé.
      zoomOnPoint(mapRef.current, center, FOCUS_ZOOM)
      focusedCentroidRef.current = center
      setFocusedParcelleId(rpgId)
    },
    fitParcelles(parcelles: SelectedParcelle[]) {
      const centroids = parcelles.flatMap(({ centroid }) => (centroid ? [centroid] : []))
      if (!mapRef.current || centroids.length === 0) return
      const xs = centroids.map(({ x }) => x)
      const ys = centroids.map(({ y }) => y)
      // Emprise des centroïdes : la marge autour garde visibles les parcelles des bords
      zoomOnBbox(
        mapRef.current,
        [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
        {
          padding: BOUNDS_PADDING * 2,
          minZoom: PARCELLES_MIN_ZOOM,
          maxZoom: FOCUS_ZOOM,
        }
      )
    },
    getBounds() {
      const bounds = mapRef.current?.getBounds()
      return bounds && [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()]
    },
    async findParcelleAt({ x, y }) {
      const currentMap = mapRef.current
      if (!currentMap) throw new Error('Carte non chargée')
      const point: [number, number] = [x, y]
      const previousCamera = { center: currentMap.getCenter(), zoom: currentMap.getZoom() }
      clearFocus()
      // Sous le voile, les sauts sans animation cachent le fond vide d'un point hors de France
      pendingFindsRef.current++
      setIsFinding(true)
      try {
        currentMap.jumpTo({ center: point, zoom: Math.max(currentMap.getZoom(), FOCUS_ZOOM) })
        await waitForIdle(currentMap)

        // Déplacée entre-temps, la carte ne montre peut-être plus le point
        if (!currentMap.getBounds().contains(point) || currentMap.getZoom() < PARCELLES_MIN_ZOOM) {
          throw new Error('Point sorti de la carte')
        }
        if (!currentMap.getLayer(PARCELLES_PROBE_LAYER_ID)) {
          throw new Error('Parcelles non affichées')
        }
        // La couche sonde n'est jamais masquée ni filtrée : les cultures cachées comptent aussi
        const [feature] = currentMap.queryRenderedFeatures(currentMap.project(point), {
          layers: [PARCELLES_PROBE_LAYER_ID],
        })
        const parcelle = feature ? readParcelleAgricole(feature) : null
        if (!feature || !parcelle) {
          currentMap.jumpTo(previousCamera)
          return null
        }
        return {
          rpgId: parcelle.rpgId,
          surface: parcelle.surface,
          cultureCode: parcelle.cultureCode,
          centroid: getCentroid(feature.geometry),
        }
      } finally {
        pendingFindsRef.current--
        if (pendingFindsRef.current === 0) setIsFinding(false)
      }
    },
  }))

  const handleAacChange = (aacId: string) => {
    const aac = aacs.find((item) => item.id === aacId)
    if (aac) {
      if (mapRef.current) fitBboxShowingParcelles(mapRef.current, aac.bbox, 800)
      setDisplayedAacId(aacId)
    }
  }

  const handleBaseMapChange = (value: BaseMapId) => {
    setLocalBaseMap(value)
    onBaseMapChange?.(value)
  }

  // Attach / detach event listeners when handlers change
  useEffect(() => {
    const events = [
      { event: 'click', handler: handleParcelleClick },
      { event: 'mousemove', handler: handleParcelleMouseMove },
      { event: 'mouseleave', handler: handleParcelleMouseLeave },
    ]

    events.forEach(({ event, handler }) => {
      mapRef.current?.on(event as any, PARCELLES_FILL_LAYER_ID, handler)
    })

    return () => {
      events.forEach(({ event, handler }) => {
        mapRef.current?.off(event as any, PARCELLES_FILL_LAYER_ID, handler)
      })
    }
  }, [handleParcelleClick, handleParcelleMouseMove, handleParcelleMouseLeave])

  // Le bandeau ne dit rien de la sélection en consultation
  const getHoveredStatus = (rpgId: string): HoveredParcelleStatus | undefined => {
    if (isReadOnly) return undefined
    if (selectedParcelleIds.includes(rpgId)) return 'selected'
    return unavailableParcelleIds.includes(rpgId) ? 'unavailable' : 'available'
  }

  const aacSelect = aacs.length > 1 && (
    <div className="relative">
      <span
        className="fr-icon-zoom-in-line fr-icon--sm absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none"
        aria-hidden="true"
      />
      <Select
        label=""
        className="fr-mb-0 w-fit max-w-80"
        nativeSelectProps={{
          'className': 'pl-10!',
          'value': displayedAacId,
          'aria-label': 'Zoomer sur une AAC',
          'onChange': (e) => handleAacChange(e.target.value),
        }}
      >
        <option value="" disabled>
          Zoomer sur une AAC
        </option>
        {aacs.map((aac) => (
          <option key={aac.id} value={aac.id}>
            {aac.label}
          </option>
        ))}
      </Select>
    </div>
  )
  // Sans autre sélecteur, le zoom sur une AAC flotte sur la carte plutôt que dans un bandeau
  const hasHeader = !hideBaseMapSelect || !hideMillesimeSelect

  return (
    <div className="flex flex-col h-full w-full">
      {/* Même en-tête que la carte de consultation, aligné sur ceux des panneaux */}
      {hasHeader && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 min-h-17 fr-p-2v shrink-0"
          style={{ background: fr.colors.decisions.background.alt.blueFrance.default }}
        >
          <div className="flex flex-wrap items-center gap-4">
            {aacSelect}
            {!hideBaseMapSelect && (
              <Select
                label=""
                className="fr-mb-0 w-fit"
                nativeSelectProps={{
                  'value': baseMap,
                  'aria-label': 'Fond de carte',
                  'onChange': (e) => handleBaseMapChange(e.target.value as BaseMapId),
                }}
              >
                {BASE_MAP_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </div>
          {!hideMillesimeSelect && (
            <MillesimeSelect value={millesime} onChange={handleMillesimeChange} />
          )}
        </div>
      )}
      <ParcelleHoverBand
        parcelle={hoveredParcelle}
        status={hoveredParcelle ? getHoveredStatus(hoveredParcelle.rpgId) : undefined}
        targetedGroup={targetedGroup}
      />
      <div className="relative flex-1 min-h-0">
        {!hasHeader && aacSelect && <div className="absolute top-2 left-2 z-10">{aacSelect}</div>}
        {isMapLoading && (
          <div className="flex absolute left-0 right-0 top-0 bottom-0 items-center justify-center">
            <Loader size="lg" />
          </div>
        )}
        {/* Annoncée par le formulaire de recherche : le voile reste muet */}
        {isFinding && (
          <div
            aria-hidden
            className="flex flex-col absolute inset-0 z-10 items-center justify-center gap-4"
            style={{ background: fr.colors.decisions.background.default.grey.default }}
          >
            <Loader size="lg" />
            <p className="fr-text--sm fr-mb-0">Recherche de la parcelle…</p>
          </div>
        )}
        <div
          ref={mapContainerRef}
          className={`flex justify-between h-full w-full${isReadOnly ? '' : ' editing-glow'}`}
        />
      </div>
    </div>
  )
})

const ParcellesSelectionMap = forwardRef<ParcellesSelectionMapHandle, ParcellesSelectionMapProps>(
  function ParcellesSelectionMap(props, ref) {
    return (
      <MapErrorBoundary>
        <ParcellesSelectionMapContent {...props} ref={ref} />
      </MapErrorBoundary>
    )
  }
)

export default ParcellesSelectionMap
