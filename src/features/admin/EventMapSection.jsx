import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { AlertTriangle, MapPin, RotateCcw, X } from 'lucide-react'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'
import ErrorState from '../../components/ui/ErrorState'
import {
  SIMULATED_MAP_INCIDENTS,
  ZONE_POLYGONS,
  buildZonesGeoJSON,
  buildZoneLabelsGeoJSON,
} from './mockMapData'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

function createIncidentMarkerElement(incident, onSelect) {
  const element = document.createElement('button')
  element.type = 'button'
  element.setAttribute('aria-label', `Simulated incident ${incident.id}: ${incident.type}`)
  element.title = `${incident.id} — ${incident.type} (Simulated)`
  element.style.cssText = [
    'width:28px', 'height:28px', 'border-radius:50%',
    'background:#dc2626', 'border:2.5px solid #fff',
    'box-shadow:0 2px 6px rgba(0,0,0,0.5)',
    'display:flex', 'align-items:center', 'justify-content:center',
    'color:#fff', 'cursor:pointer', 'transition:transform 0.15s,outline-color 0.15s',
  ].join(';')
  element.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`
  element.addEventListener('mouseenter', () => { element.style.transform = 'scale(1.15)' })
  element.addEventListener('mouseleave', () => { element.style.transform = 'scale(1)' })
  element.addEventListener('focus', () => {
    element.style.outline = '3px solid #2dd4bf'
    element.style.outlineOffset = '3px'
  })
  element.addEventListener('blur', () => {
    element.style.outline = 'none'
  })
  element.addEventListener('click', (event) => {
    event.stopPropagation()
    onSelect(incident)
  })
  return element
}

// ── Map base style ────────────────────────────────────────────────────────────
// glyphs URL is required for text/symbol layers; use MapLibre's public CDN.
const MAP_STYLE = {
  version: 8,
  glyphs: 'https://fonts.openmaptiles.org/{fontstack}/{range}.pbf',
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
}

// ── Legend items (keep in sync with getDensityInfo thresholds) ────────────────
const LEGEND_ITEMS = [
  { label: 'Low (0–39%)',       color: 'bg-green-500'  },
  { label: 'Moderate (40–59%)', color: 'bg-yellow-500' },
  { label: 'High (60–79%)',     color: 'bg-orange-500' },
  { label: 'Critical (80–100%)',color: 'bg-red-500'    },
]

// ── Zone bounds (computed once from polygon coords) ───────────────────────────
function computeZoneBounds() {
  const allCoords = Object.values(ZONE_POLYGONS).flat(2)
  const lngs = allCoords.map((c) => c[0])
  const lats = allCoords.map((c) => c[1])
  return [
    [Math.min(...lngs) - 0.0015, Math.min(...lats) - 0.0015],
    [Math.max(...lngs) + 0.0015, Math.max(...lats) + 0.0015],
  ]
}
const ZONE_BOUNDS = computeZoneBounds()

// All three density overlay layers toggled together
const DENSITY_LAYER_IDS = ['zones-fill', 'zones-outline', 'zones-labels']

// ── Component ─────────────────────────────────────────────────────────────────
export default function EventMapSection({ incidents = SIMULATED_MAP_INCIDENTS }) {
  const containerRef  = useRef(null)
  const mapRef        = useRef(null)
  const mapLoadedRef  = useRef(false)
  const markersRef    = useRef([])

  const [selectedZone,       setSelectedZone]       = useState(null)
  const [selectedIncidentId, setSelectedIncidentId] = useState(null)
  const [showDensityOverlay, setShowDensityOverlay] = useState(true)
  const [mapError,           setMapError]           = useState(false)

  const selectedIncident = incidents.find((inc) => inc.id === selectedIncidentId) || null

  // ── Map initialisation ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    let map
    try {
      map = new maplibregl.Map({
        container:        containerRef.current,
        style:            MAP_STYLE,
        bounds:           ZONE_BOUNDS,
        fitBoundsOptions: { padding: 48, duration: 0 },
        attributionControl: true,
      })
    } catch {
      queueMicrotask(() => setMapError(true))
      return
    }

    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

    map.on('error', (event) => {
      const status = event?.error?.status
      if (
        (typeof status === 'number' && status >= 400) ||
        event?.error?.message?.toLowerCase().includes('failed to fetch') ||
        event?.error?.name === 'NetworkError'
      ) {
        queueMicrotask(() => setMapError(true))
      }
    })

    const loadTimeout = window.setTimeout(() => {
      if (!mapLoadedRef.current) {
        queueMicrotask(() => setMapError(true))
      }
    }, 15000)

    map.on('load', () => {
      window.clearTimeout(loadTimeout)
      mapLoadedRef.current = true

      // ── Zone polygon source ─────────────────────────────────────────────
      const zonesGeoJSON  = buildZonesGeoJSON(incidents)
      const labelsGeoJSON = buildZoneLabelsGeoJSON(incidents)

      map.addSource('zones', { type: 'geojson', data: zonesGeoJSON })

      // Fill — semi-transparent density colour
      map.addLayer({
        id:     'zones-fill',
        type:   'fill',
        source: 'zones',
        paint: {
          'fill-color':   ['get', 'color'],
          'fill-opacity': 0.52,
        },
      })

      // Outline — solid, slightly thicker border in the same hue (darker shade)
      map.addLayer({
        id:     'zones-outline',
        type:   'line',
        source: 'zones',
        paint: {
          'line-color':   ['get', 'outlineColor'],
          'line-width':   3,
          'line-opacity': 1,
        },
      })

      // ── Zone label source (Points at zone centroids) ────────────────────
      map.addSource('zone-labels', { type: 'geojson', data: labelsGeoJSON })

      // Labels — "ZONE A · 84%" centred on each zone, colour matches density
      map.addLayer({
        id:     'zones-labels',
        type:   'symbol',
        source: 'zone-labels',
        layout: {
          'text-field':        ['get', 'mapLabel'],
          'text-size':         14,
          'text-font':         ['Open Sans Bold', 'Open Sans Regular'],
          'text-anchor':       'center',
          'text-allow-overlap': true,   // always visible, never hidden by other symbols
          'text-ignore-placement': true,
        },
        paint: {
          'text-color':       ['get', 'labelColor'],
          'text-halo-color':  'rgba(0,0,0,0.75)',
          'text-halo-width':  2,
          'text-halo-blur':   0,
        },
      })

      // ── Zone interaction ────────────────────────────────────────────────
      map.on('mouseenter', 'zones-fill', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'zones-fill', () => {
        map.getCanvas().style.cursor = ''
      })

      map.on('click', 'zones-fill', (e) => {
        const feat = e.features?.[0]
        if (!feat) return
        setSelectedIncidentId(null)
        setSelectedZone({
          id:              feat.properties.id,
          name:            feat.properties.name,
          occupancy:       Number(feat.properties.occupancy),
          capacity:        Number(feat.properties.capacity),
          percentage:      Number(feat.properties.percentage),
          status:          feat.properties.status,
          trend:           feat.properties.trend,
          densityCategory: feat.properties.densityCategory,
          riskLevel:       feat.properties.riskLevel,
          activeIncidents: Number(feat.properties.activeIncidents),
        })
      })

      // ── Incident markers (DOM elements — always above canvas layers) ────
      incidents.filter((inc) => Array.isArray(inc.coordinates) && inc.coordinates.length === 2).forEach((inc) => {
        const el = createIncidentMarkerElement(inc, (selectedIncident) => {
          setSelectedZone(null)
          setSelectedIncidentId(selectedIncident.id)
        })

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat(inc.coordinates)
          .addTo(map)
        markersRef.current.push(marker)
      })
    })

    // Keep map canvas sized to its container
    const ro = new ResizeObserver(() => map.resize())
    ro.observe(containerRef.current)

    return () => {
      window.clearTimeout(loadTimeout)
      ro.disconnect()
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
      map.remove()
      mapRef.current   = null
      mapLoadedRef.current = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoadedRef.current) return

    const zonesSource = map.getSource('zones')
    const labelsSource = map.getSource('zone-labels')
    if (zonesSource?.setData) zonesSource.setData(buildZonesGeoJSON(incidents))
    if (labelsSource?.setData) labelsSource.setData(buildZoneLabelsGeoJSON(incidents))

    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []

    incidents
      .filter((incident) => Array.isArray(incident.coordinates) && incident.coordinates.length === 2)
      .forEach((incident) => {
        const element = createIncidentMarkerElement(incident, (selectedIncident) => {
          setSelectedZone(null)
          setSelectedIncidentId(selectedIncident.id)
        })
        const marker = new maplibregl.Marker({ element })
          .setLngLat(incident.coordinates)
          .addTo(map)
        markersRef.current.push(marker)
      })
  }, [incidents])

  // ── Density overlay toggle ──────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const apply = () => {
      const v = showDensityOverlay ? 'visible' : 'none'
      DENSITY_LAYER_IDS.forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v)
      })
    }

    // Guard: layers are created inside map.on('load') which is async.
    // If the map hasn't finished loading yet, queue the apply.
    if (mapLoadedRef.current) {
      apply()
    } else {
      map.once('load', apply)
    }
  }, [showDensityOverlay])

  // ── Reset view ──────────────────────────────────────────────────────────────
  const handleResetView = () => {
    mapRef.current?.fitBounds(ZONE_BOUNDS, { padding: 48, duration: 500 })
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <Card
      id="map"
      className="lg:col-span-2"
      header={
        <>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Interactive Event Map
              <span className="ml-1.5 text-[10px] font-normal text-slate-500 uppercase tracking-wider">
                Simulated Prototype
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Fictional demo coordinates — click a zone polygon or incident marker for details
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Density toggle */}
            <button
              type="button"
              onClick={() => setShowDensityOverlay((p) => !p)}
              aria-pressed={showDensityOverlay}
              title="Toggle simulated crowd-density zone overlay"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                showDensityOverlay
                  ? 'bg-teal-500/15 text-teal-300 border-teal-500/30 hover:bg-teal-500/25'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white hover:bg-slate-700'
              }`}
            >
              Density: {showDensityOverlay ? 'On' : 'Off'}
            </button>

            {/* Reset view */}
            <button
              type="button"
              onClick={handleResetView}
              title="Reset map view to event area"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset View</span>
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-3">

        {/* ── Map canvas ─────────────────────────────────────────────────── */}
        <div className="relative h-72 sm:h-96 w-full rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
          {mapError ? (
            <ErrorState
              title="Map unavailable"
              message="Unable to load map tiles or WebGL context. Simulated zone data is still available in the Zone Overview section."
              className="h-full border-0 rounded-none"
            />
          ) : (
            <div ref={containerRef} className="w-full h-full" />
          )}

          {/* ── Zone detail panel ─────────────────────────────────────── */}
          {selectedZone && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-72 bg-slate-900/97 backdrop-blur-sm border border-slate-600 rounded-xl p-4 shadow-2xl z-10">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                    Simulated Zone Data
                  </span>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    {selectedZone.name}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedZone(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-md hover:bg-slate-700 flex-shrink-0"
                  aria-label="Close zone details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Occupancy / Capacity */}
              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-700">
                  <span className="text-slate-400 block mb-0.5">Occupancy</span>
                  <span className="text-sm font-bold text-white">
                    {selectedZone.occupancy.toLocaleString()}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-700">
                  <span className="text-slate-400 block mb-0.5">Capacity</span>
                  <span className="text-sm font-bold text-white">
                    {selectedZone.capacity.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Detail rows */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Fill level</span>
                  <span className="font-semibold text-white">{selectedZone.percentage}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Density</span>
                  <span className="font-semibold text-white">{selectedZone.densityCategory}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Risk level</span>
                  <span className="font-semibold text-white">{selectedZone.riskLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Crowd trend</span>
                  <span className="font-semibold text-white">{selectedZone.trend}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Active incidents</span>
                  <span className="font-semibold text-white">{selectedZone.activeIncidents}</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-700">
                  <span className="text-slate-400">Zone status</span>
                  <StatusBadge status={selectedZone.status} />
                </div>
              </div>
            </div>
          )}

          {/* ── Incident detail panel ─────────────────────────────────── */}
          {selectedIncident && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-72 bg-slate-900/97 backdrop-blur-sm border border-slate-600 rounded-xl p-4 shadow-2xl z-10">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                    Simulated Incident
                  </span>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    {selectedIncident.id} — {selectedIncident.type}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIncidentId(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-md hover:bg-slate-700 flex-shrink-0"
                  aria-label="Close incident details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Zone</span>
                  <span className="font-semibold text-white">{selectedIncident.zone}</span>
                </div>
                {selectedIncident.locationName && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Location</span>
                    <span className="font-semibold text-white text-right">{selectedIncident.locationName}</span>
                  </div>
                )}
                {selectedIncident.coordinates && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Coordinates</span>
                    <span className="font-mono text-[11px] text-slate-200">
                      {selectedIncident.coordinates[1].toFixed(4)},&thinsp;
                      {selectedIncident.coordinates[0].toFixed(4)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Severity</span>
                  <span className="font-semibold text-white">{selectedIncident.priority}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Responder</span>
                  <span className="font-semibold text-white">
                    {selectedIncident.responder || 'Unassigned'}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-700">
                  <span className="text-slate-400">Status</span>
                  <StatusBadge status={selectedIncident.status} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Map legend ─────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
          {LEGEND_ITEMS.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-sm flex-shrink-0 ${item.color}`} />
              <span>{item.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-red-600 border-2 border-white inline-flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-2.5 h-2.5 text-white" />
            </span>
            <span>Incident</span>
          </div>
          <div className="flex items-center gap-1 text-slate-500 ml-auto">
            <MapPin className="w-3.5 h-3.5" />
            <span>Simulated demo coordinates</span>
          </div>
        </div>

      </div>
    </Card>
  )
}
