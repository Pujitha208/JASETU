export const SIMULATED_VOLUNTEER = {
  name: 'Prototype Volunteer',
  team: 'Safety Support Team',
}

export const SIMULATED_ASSIGNMENT_DETAILS = {
  'INC-204': {
    assignedAt: '2026-12-02T11:24:00',
    instructions: 'Coordinate with the on-site medical team and keep the nearby steps clear.',
  },
  'INC-202': {
    assignedAt: '2026-12-02T11:12:00',
    instructions: 'Follow security checkpoint guidance and assist with the reported person request.',
  },
  'INC-201': {
    assignedAt: '2026-12-02T10:56:00',
    instructions: 'Follow on-site guidance and share any relevant updates with the coordination team.',
  },
}

export function formatAssignmentTime(value, status) {
  if (!value) {
    return status && status !== 'OPEN' ? 'Assigned (time not recorded)' : 'Not assigned yet'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Time unavailable'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}
