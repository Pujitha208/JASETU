// Simulated prototype data for Admin Operations Dashboard (Step 4).
// All figures, statuses, and timestamps are static placeholders for UI demonstration only.

export const SIMULATED_EVENT_CONTEXT = {
  eventName: 'Pushkaralu Operations (Prototype)',
  sectorLabel: 'Simulated Event Context',
}

export const SIMULATED_KPIS = [
  {
    id: 'active-incidents',
    label: 'Active Incidents',
    value: '7',
    context: '3 high priority (simulated)',
    status: 'OPEN',
  },
  {
    id: 'open-incidents',
    label: 'Open Incidents',
    value: '3',
    context: 'Awaiting assignment (simulated)',
    status: 'ASSIGNED',
  },
  {
    id: 'responders-available',
    label: 'Responders Available',
    value: '24',
    context: 'Out of 48 total (simulated)',
    status: 'NORMAL',
  },
  {
    id: 'monitored-zones',
    label: 'Monitored Zones',
    value: '4',
    context: 'Zones A–D (simulated)',
    status: 'NORMAL',
  },
]

export const SIMULATED_ZONES = [
  {
    id: 'zone-a',
    name: 'Zone A — Main Ghat',
    occupancy: 4200,
    capacity: 5000,
    percentage: 84,
    status: 'HIGH_OCCUPANCY',
    trend: 'Increasing',
  },
  {
    id: 'zone-b',
    name: 'Zone B — North Entry',
    occupancy: 2150,
    capacity: 3500,
    percentage: 61,
    status: 'BUSY',
    trend: 'Stable',
  },
  {
    id: 'zone-c',
    name: 'Zone C — East Corridor',
    occupancy: 1120,
    capacity: 3000,
    percentage: 37,
    status: 'NORMAL',
    trend: 'Decreasing',
  },
  {
    id: 'zone-d',
    name: 'Zone D — South Exit',
    occupancy: 2850,
    capacity: 3000,
    percentage: 95,
    status: 'RESTRICTED',
    trend: 'Increasing',
  },
]

export const SIMULATED_INCIDENTS = [
  {
    id: 'INC-204',
    type: 'Medical assistance',
    zone: 'Zone A',
    locationName: 'Main Ghat — North Steps',
    coordinates: [80.6453, 16.5075],
    priority: 'High',
    status: 'RESPONDING',
    responder: 'Assigned',
    time: '4 mins ago',
  },
  {
    id: 'INC-203',
    type: 'Route blockage',
    zone: 'Zone D',
    locationName: 'South Exit — Barricade Gate 2',
    coordinates: [80.6502, 16.5044],
    priority: 'Critical',
    status: 'OPEN',
    responder: '',
    time: '9 mins ago',
  },
  {
    id: 'INC-202',
    type: 'Lost person',
    zone: 'Zone B',
    locationName: 'North Entry — Security Checkpoint',
    coordinates: [80.6494, 16.5074],
    priority: 'Medium',
    status: 'ASSIGNED',
    responder: 'Available',
    time: '16 mins ago',
  },
  {
    id: 'INC-201',
    type: 'General assistance',
    zone: 'Zone C',
    locationName: 'East Corridor — Medical Tent',
    coordinates: [80.6462, 16.5045],
    priority: 'Low',
    status: 'RESOLVED',
    responder: 'Available',
    time: '32 mins ago',
  },
]

export const SIMULATED_RESPONDERS = [
  { label: 'Available', count: 24, status: 'NORMAL' },
  { label: 'Assigned', count: 15, status: 'ASSIGNED' },
  { label: 'Busy', count: 9, status: 'BUSY' },
]

export const SIMULATED_VOLUNTEER_ROSTER = [
  {
    id: 'VOL-01',
    name: 'Aarav Sharma',
    team: 'Medical Support',
    zone: 'Zone A',
    availability: 'BUSY',
    assignedIncidentIds: ['INC-204'],
  },
  {
    id: 'VOL-02',
    name: 'Priya Nair',
    team: 'Crowd Guidance',
    zone: 'Zone B',
    availability: 'NORMAL',
    assignedIncidentIds: ['INC-202'],
  },
  {
    id: 'VOL-03',
    name: 'Rohan Verma',
    team: 'Route Safety',
    zone: 'Zone D',
    availability: 'NORMAL',
    assignedIncidentIds: [],
  },
]

export const SIMULATED_ACTIVITY = [
  {
    id: 'act-1',
    text: 'Simulated incident INC-204 reported in Zone A',
    time: '4 mins ago',
  },
  {
    id: 'act-2',
    text: 'Simulated responder team assigned to INC-202',
    time: '15 mins ago',
  },
  {
    id: 'act-3',
    text: 'Simulated Zone D status updated to Restricted',
    time: '22 mins ago',
  },
  {
    id: 'act-4',
    text: 'Simulated incident INC-201 marked Resolved',
    time: '32 mins ago',
  },
]
