import { useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { AlertTriangle, MapPin, RotateCcw, X } from 'lucide-react'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'
import ErrorState from '../../components/ui/ErrorState'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

const MAP_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm', minzoom: 0, maxzoom: 19 }],
}

function makeMarker(incident, onSelect) {
  const element = document.createElement('button')
  element.type = 'button'
  element.setAttribute('aria-label', `Incident ${incident.id}: ${incident.type}`)
  element.title = `${incident.type} — ${incident.priority}`
  element.style.cssText = [
    'width:30px', 'height:30px', 'border-radius:50%',
    'background:#dc2626', 'border:2px solid white',
    'box-shadow:0 2px 7px rgba(0,0,0,.45)',
    'display:flex', 'align-items:center', 'justify-content:center',
    'color:white', 'cursor:pointer',
  ].join(';')
  element.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>'
  element.addEventListener('click', (event) => {
    event.stopPropagation()
    onSelect(incident)
  })
  return element
}

function makeFacilityMarker(facility) {
  const element = document.createElement('div')
  element.title = `${facility.name} (${facility.facility_type || 'Facility'})`
  element.style.cssText = [
    'width:24px', 'height:24px', 'border-radius:50%',
    'background:#0d9488', 'border:2px solid white',
    'box-shadow:0 2px 6px rgba(0,0,0,.4)',
    'display:flex', 'align-items:center', 'justify-content:center',
    'color:white', 'font-size:11px', 'font-weight:700',
  ].join(';')
  element.textContent = 'F'
  return element
}

export default function EventMapSection({ incidents = [], zones = [], facilities = [] }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState(null)

  const zoneNames = useMemo(
    () => new Map(zones.map((zone) => [zone.id, zone.name])),
    [zones]
  )

  const mappedIncidents = useMemo(() => incidents.map((row) => {
    const latitude = Number(row.latitude)
    const longitude = Number(row.longitude)
    const hasCoordinates =
      row.latitude !== null && row.latitude !== undefined && row.latitude !== '' &&
      row.longitude !== null && row.longitude !== undefined && row.longitude !== '' &&
      Number.isFinite(latitude) && Number.isFinite(longitude) &&
      latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180

    return {
      ...row,
      type: row.incident_type || row.title || 'Incident',
      zone: zoneNames.get(row.zone_id) || 'Unassigned',
      locationName: row.location || '',
      coordinates: hasCoordinates ? [longitude, latitude] : null,
      priority: String(row.priority || 'medium').toUpperCase(),
      status: String(row.status || 'open').toUpperCase(),
    }
  }), [incidents, zoneNames])

  const locatedIncidents = useMemo(
    () => mappedIncidents.filter((incident) => incident.coordinates),
    [mappedIncidents]
  )

  const locatedFacilities = useMemo(
    () =>
      (facilities || [])
        .map((f) => {
          const lat = Number(f.latitude)
          const lng = Number(f.longitude)
          const valid =
            f.latitude != null && f.longitude != null &&
            Number.isFinite(lat) && Number.isFinite(lng) &&
            lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
          return valid ? { ...f, coordinates: [lng, lat] } : null
        })
        .filter(Boolean),
    [facilities]
  )

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    let map
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: MAP_STYLE,
        // Approximate city-level fallback for Guntur, Andhra Pradesh
        center: [80.4365, 16.3067],
        zoom: 12,
        attributionControl: true,
      })
      mapRef.current = map
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
      map.on('load', () => {
        setMapReady(true)
        map.resize()
      })
      map.on('error', (event) => {
        if (event?.error) setMapError(true)
      })
    } catch {
      setMapError(true)
    }

    const resizeObserver = new ResizeObserver(() => map?.resize())
    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      map?.remove()
      mapRef.current = null
      setMapReady(false)
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []

    locatedIncidents.forEach((incident) => {
      const marker = new maplibregl.Marker({ element: makeMarker(incident, setSelectedIncident) })
        .setLngLat(incident.coordinates)
        .addTo(map)
      markersRef.current.push(marker)
    })

    locatedFacilities.forEach((facility) => {
      const marker = new maplibregl.Marker({ element: makeFacilityMarker(facility) })
        .setLngLat(facility.coordinates)
        .addTo(map)
      markersRef.current.push(marker)
    })

    if (locatedIncidents.length === 1) {
      map.flyTo({ center: locatedIncidents[0].coordinates, zoom: 15, duration: 500 })
    } else if (locatedIncidents.length > 1) {
      const bounds = new maplibregl.LngLatBounds()
      locatedIncidents.forEach((incident) => bounds.extend(incident.coordinates))
      map.fitBounds(bounds, { padding: 55, maxZoom: 15, duration: 500 })
    }
  }, [locatedIncidents, locatedFacilities, mapReady])

  const resetView = () => {
    const map = mapRef.current
    if (!map || !locatedIncidents.length) return
    if (locatedIncidents.length === 1) {
      map.flyTo({ center: locatedIncidents[0].coordinates, zoom: 15 })
      return
    }
    const bounds = new maplibregl.LngLatBounds()
    locatedIncidents.forEach((incident) => bounds.extend(incident.coordinates))
    map.fitBounds(bounds, { padding: 55, maxZoom: 15 })
  }

  return (
    <Card
      id="map"
      className="lg:col-span-2"
      header={
        <div className="flex w-full items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Interactive Event Map
              <span className="ml-1.5 text-[10px] font-normal text-emerald-400 uppercase tracking-wider">
                Live incident data
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing reported incidents with saved GPS coordinates.
            </p>
          </div>
          <button
            type="button"
            onClick={resetView}
            disabled={!locatedIncidents.length}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-300 bg-slate-800 rounded-lg border border-slate-700 disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset View</span>
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="relative h-72 sm:h-96 w-full rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
          {mapError ? (
            <ErrorState
              title="Map unavailable"
              message="Map tiles could not be loaded. Check your internet connection and refresh."
              className="h-full border-0 rounded-none"
            />
          ) : (
            <div ref={containerRef} className="w-full h-full" />
          )}

          {mapReady && locatedIncidents.length === 0 && !mapError && (
            <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-sm pointer-events-none">
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/90 bg-slate-900/90 px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-white">No GPS-located incidents yet</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Incident locations will appear here when GPS data is available.
                  </p>
                </div>
              </div>
            </div>
          )}

          {selectedIncident && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-72 bg-slate-900/97 border border-slate-600 rounded-xl p-4 shadow-2xl z-10">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    Live incident
                  </span>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    {selectedIncident.type}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIncident(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-md"
                  aria-label="Close incident details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Zone</span>
                  <span className="text-white">{selectedIncident.zone}</span>
                </div>
                {selectedIncident.locationName && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Location</span>
                    <span className="text-white text-right">{selectedIncident.locationName}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Priority</span>
                  <span className="text-white">{selectedIncident.priority}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Status</span>
                  <StatusBadge status={selectedIncident.status} />
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-700 pt-2">
                  <span className="text-slate-400">GPS</span>
                  <span className="font-mono text-slate-200">
                    {selectedIncident.coordinates[1].toFixed(5)}, {selectedIncident.coordinates[0].toFixed(5)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 border-2 border-white" />
            <span>Live incident marker</span>
          </div>
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{mappedIncidents.length} incidents loaded · {locatedIncidents.length} with GPS</span>
          </div>
        </div>
      </div>
    </Card>
  )
}
