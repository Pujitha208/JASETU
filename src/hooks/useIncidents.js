import { useContext } from 'react'
import { IncidentContext } from '../context/incidentContext'

export default function useIncidents() {
  const context = useContext(IncidentContext)
  if (!context) {
    throw new Error('useIncidents must be used within IncidentProvider')
  }
  return context
}
