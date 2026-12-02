import { SIMULATED_ZONES, SIMULATED_INCIDENTS } from './mockAdminData'

// Fictional/demo center coordinates for the simulated event area (no real venue)
export const DEMO_MAP_CENTER = [80.648, 16.506]
export const DEMO_MAP_ZOOM = 15.2

// Simulated GeoJSON polygon boundaries for Zones A-D
export const ZONE_POLYGONS = {
  'zone-a': [
    [
      [80.6442, 16.5082],
      [80.6476, 16.5082],
      [80.6476, 16.5061],
      [80.6442, 16.5061],
      [80.6442, 16.5082],
    ],
  ],
  'zone-b': [
    [
      [80.6480, 16.5082],
      [80.6515, 16.5082],
      [80.6515, 16.5061],
      [80.6480, 16.5061],
      [80.6480, 16.5082],
    ],
  ],
  'zone-c': [
    [
      [80.6442, 16.5057],
      [80.6476, 16.5057],
      [80.6476, 16.5036],
      [80.6442, 16.5036],
      [80.6442, 16.5057],
    ],
  ],
  'zone-d': [
    [
      [80.6480, 16.5057],
      [80.6515, 16.5057],
      [80.6515, 16.5036],
      [80.6480, 16.5036],
      [80.6480, 16.5057],
    ],
  ],
}

// Centroid of each zone polygon for label placement
export const ZONE_LABEL_COORDS = {
  'zone-a': [80.6459, 16.50715],
  'zone-b': [80.64975, 16.50715],
  'zone-c': [80.6459, 16.50465],
  'zone-d': [80.64975, 16.50465],
}

export const ZONE_STATUS_COLORS = {
  NORMAL: '#10b981',         // green
  BUSY: '#f59e0b',           // orange/amber
  HIGH_OCCUPANCY: '#ef4444', // red
  RESTRICTED: '#64748b',     // grey
}

/**
 * Returns fill color, border color, label text color, density category and risk
 * based on occupancy percentage.
 *
 * Color scale:
 *   0–39%   Low      → green  #22c55e
 *   40–59%  Moderate → yellow #eab308
 *   60–79%  High     → orange #f97316
 *   80–100% Critical → red    #ef4444
 */
export function getDensityInfo(percentage) {
  if (percentage >= 80) {
    return {
      category: 'Critical',
      riskLevel: 'Critical',
      fillColor: '#ef4444',
      outlineColor: '#dc2626',
      labelColor: '#ffffff',
    }
  }
  if (percentage >= 60) {
    return {
      category: 'High',
      riskLevel: 'High',
      fillColor: '#f97316',
      outlineColor: '#ea580c',
      labelColor: '#ffffff',
    }
  }
  if (percentage >= 40) {
    return {
      category: 'Moderate',
      riskLevel: 'Moderate',
      fillColor: '#eab308',
      outlineColor: '#ca8a04',
      labelColor: '#1e1b04',  // dark on yellow for contrast
    }
  }
  return {
    category: 'Low',
    riskLevel: 'Low',
    fillColor: '#22c55e',
    outlineColor: '#16a34a',
    labelColor: '#052e16',  // dark on green for contrast
  }
}

/**
 * Builds the GeoJSON FeatureCollection for all zones.
 * Each feature carries all properties needed for fill, outline, label and
 * the zone detail panel — no second source is required.
 */
export function buildZonesGeoJSON(incidents = SIMULATED_INCIDENTS) {
  return {
    type: 'FeatureCollection',
    features: SIMULATED_ZONES.map((zone) => {
      const density = getDensityInfo(zone.percentage)
      const shortZone = zone.name.split(' — ')[0]   // e.g. "Zone A"
      const shortLabel = shortZone.replace('Zone ', 'ZONE ') // "ZONE A"
      const activeIncidents = incidents.filter(
        (inc) => inc.zone === shortZone && inc.status !== 'RESOLVED'
      ).length

      return {
        type: 'Feature',
        id: zone.id,
        properties: {
          id: zone.id,
          name: zone.name,
          shortZone,
          occupancy: zone.occupancy,
          capacity: zone.capacity,
          percentage: zone.percentage,
          status: zone.status,
          trend: zone.trend || 'Stable',
          densityCategory: density.category,
          riskLevel: density.riskLevel,
          activeIncidents,
          // Map paint properties
          color: density.fillColor,
          outlineColor: density.outlineColor,
          labelColor: density.labelColor,
          // Label text rendered directly on map — e.g. "ZONE A · 84%"
          mapLabel: `${shortLabel} · ${zone.percentage}%`,
        },
        geometry: {
          type: 'Polygon',
          coordinates: ZONE_POLYGONS[zone.id] || [],
        },
      }
    }),
  }
}

/**
 * Builds a Point FeatureCollection for zone label symbols.
 * Uses the centroid of each zone polygon so labels sit at the visual centre.
 * Carries the same color and label properties as the polygon features.
 */
export function buildZoneLabelsGeoJSON(incidents = SIMULATED_INCIDENTS) {
  return {
    type: 'FeatureCollection',
    features: SIMULATED_ZONES.map((zone) => {
      const density = getDensityInfo(zone.percentage)
      const shortZone = zone.name.split(' — ')[0]
      const shortLabel = shortZone.replace('Zone ', 'ZONE ')
      const activeIncidents = incidents.filter(
        (inc) => inc.zone === shortZone && inc.status !== 'RESOLVED'
      ).length

      return {
        type: 'Feature',
        properties: {
          id: zone.id,
          mapLabel: `${shortLabel} · ${zone.percentage}%`,
          labelColor: density.labelColor,
          fillColor: density.fillColor,
          activeIncidents,
        },
        geometry: {
          type: 'Point',
          coordinates: ZONE_LABEL_COORDS[zone.id] || DEMO_MAP_CENTER,
        },
      }
    }),
  }
}

// Separate simulated map-position mapping for existing mock incidents
const INCIDENT_COORDS = {
  'INC-204': [80.6453, 16.5075],
  'INC-203': [80.6502, 16.5044],
  'INC-202': [80.6494, 16.5074],
  'INC-201': [80.6462, 16.5045],
}

export const SIMULATED_MAP_INCIDENTS = SIMULATED_INCIDENTS.map((inc) => ({
  ...inc,
  coordinates: INCIDENT_COORDS[inc.id] || DEMO_MAP_CENTER,
}))
