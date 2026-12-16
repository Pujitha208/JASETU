import { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import useIncidents from '../../hooks/useIncidents';
import { sortIncidents } from '../../lib/prototypeIncidentStore';
import { filterAdminIncidents, getIncidentPriorityIntelligence } from '../../lib/adminAnalytics';
import { isValidIncidentTransition } from '../../lib/incidentLifecycle';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  generateUniquePrototypeReference,
  validateIncidentSubmission,
} from '../../lib/incidentValidation';
import { normalizeIncident } from '../../lib/incidentNormalization';
import IncidentTimeline from './IncidentTimeline';


// Helper mapping between mock status values and userâ€‘facing status labels
const STATUS_LABELS = {
  OPEN: 'Reported',
  ASSIGNED: 'Acknowledged',
  RESPONDING: 'Responding',
  RESOLVED: 'Resolved',
};
const STATUS_OPTIONS = ['Reported', 'Acknowledged', 'Responding', 'Resolved'];

const PRIORITY_STYLES = {
  Critical: 'text-red-400 font-semibold',
  High: 'text-orange-400 font-medium',
  Medium: 'text-amber-400 font-medium',
  Low: 'text-slate-400',
};

export default function IncidentManagementSection({
  incidents,
  responders = [],
  onUpdateIncident,
  onAssignVolunteer,
  volunteerLoadError = '',
}) {
  const { addIncident } = useIncidents();
  const [filterSeverity, setFilterSeverity] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterZone, setFilterZone] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterDateRange, setFilterDateRange] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [selectedId, setSelectedId] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({ category: '', priority: 'Medium', location: '', description: '' });
  // Coordinates are stored as [longitude, latitude] for the map/repository.
  const [gpsCoordinates, setGpsCoordinates] = useState(null);
  const [newErrors, setNewErrors] = useState({});
  const [createError, setCreateError] = useState('');
  // draftStatus/draftResponder are null when no user edit has been made since
  // opening the modal. The UI falls back to selected.status/selected.responder
  // when they are null, so external context updates are always reflected.
  const [draftStatus, setDraftStatus] = useState(null);
  const [draftResponder, setDraftResponder] = useState(null);
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selected = useMemo(
    () => incidents.find((inc) => inc.id === selectedId) || null,
    [incidents, selectedId]
  );

  // Effective draft values: use user-edited overrides when present, otherwise
  // reflect the live incident state. This avoids a useEffect-based sync entirely.
  const effectiveDraftStatus = draftStatus ?? selected?.status ?? 'OPEN';
  const effectiveDraftResponder = draftResponder ?? selected?.responder ?? '';

  const openIncidentModal = (inc) => {
    setSelectedId(inc.id);
    setDraftStatus(null);
    setDraftResponder(null);
    setSaveConfirmed(false);
    setSaveError('');
  };

  const closeIncidentModal = () => {
    setSelectedId(null);
    setDraftStatus(null);
    setDraftResponder(null);
    setSaveConfirmed(false);
    setSaveError('');
  };

  const filtered = useMemo(() => {
    const matches = filterAdminIncidents(incidents, {
      priority: filterSeverity,
      status: filterStatus,
      zone: filterZone,
      category: filterCategory,
      dateRange: filterDateRange,
      search,
      statusLabels: STATUS_LABELS,
    });
    return sortIncidents(matches, sortBy);
  }, [incidents, filterSeverity, filterStatus, filterZone, filterCategory, filterDateRange, search, sortBy]);

  const updateIncident = (id, updates) => {
    if (onUpdateIncident) {
      onUpdateIncident(id, updates);
    }
  };

  return (
    <Card
      id="incidents"
      header={
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Incident Management</h3>
            <p className="text-xs text-slate-400 mt-0.5">Full list with filtering, search and edit controls</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => {
                setNewForm({ category: '', priority: 'Medium', location: '', description: '' });
                setGpsCoordinates(null);
                setNewErrors({});
                setCreateError('');
                setIsCreateOpen(true);
              }}
            >
              Log Incident
            </Button>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2 lg:grid-cols-4 sm:flex sm:items-center">
            {/* Severity filter */}
            <label htmlFor="severity-filter" className="sr-only">Filter by severity</label>
            <select
              id="severity-filter"
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            >
              <option>All</option>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </select>
            {/* Status filter */}
            <label htmlFor="status-filter" className="sr-only">Filter by status</label>
            <select
              id="status-filter"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            >
              <option>All</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {/* Category filter */}
            <label htmlFor="category-filter" className="sr-only">Filter by category</label>
            <select
              id="category-filter"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            >
              <option value="All">All categories</option>
              {INCIDENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            {/* Date range filter */}
            <label htmlFor="date-filter" className="sr-only">Filter by date range</label>
            <select
              id="date-filter"
              value={filterDateRange}
              onChange={(e) => setFilterDateRange(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            >
              <option value="All">All time</option>
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7d</option>
            </select>
            {/* Zone filter */}
            <label htmlFor="zone-filter" className="sr-only">Filter by zone</label>
            <select
              id="zone-filter"
              value={filterZone}
              onChange={(e) => setFilterZone(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            >
              <option value="All">All zones</option>
              <option value="Zone A">Zone A</option>
              <option value="Zone B">Zone B</option>
              <option value="Zone C">Zone C</option>
              <option value="Zone D">Zone D</option>
            </select>
            {/* Search */}
            <label htmlFor="incident-sort" className="sr-only">Sort incidents</label>
            <select
              id="incident-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            >
              <option value="default">Default order</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
              <option value="id">Incident ID</option>
            </select>
            <label htmlFor="incident-search" className="sr-only">Search incidents</label>
            <input
              id="incident-search"
              type="text"
              placeholder="Searchâ€¦"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            />
          </div>
          </div>
        </div>
      }
      bodyClassName="p-0"
    >
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching incidents"
          description="No incidents match the current priority, status, zone, or search filters."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFilterSeverity('All');
                setFilterStatus('All');
                setFilterZone('All');
                setFilterCategory('All');
                setFilterDateRange('All');
                setSearch('');
              }}
            >
              Reset filters
            </Button>
          }
          className="m-5"
        />
      ) : (
        <>
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-5">Incident ID</th>
              <th className="py-3 px-5">Type</th>
              <th className="py-3 px-5">Zone</th>
              <th className="py-3 px-5">Severity</th>
              <th className="py-3 px-5">Status</th>
              <th className="py-3 px-5 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-sm">
            {filtered.map((inc) => {
              const intel = getIncidentPriorityIntelligence(inc);
              return (
              <tr
                key={inc.id}
                className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                onClick={() => openIncidentModal(inc)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openIncidentModal(inc);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Open incident ${inc.id}, ${inc.type}`}
              >
                <td className="py-3.5 px-5 font-mono text-xs text-slate-300">{inc.id}</td>
                <td className="py-3.5 px-5 font-medium text-slate-100">{inc.type}</td>
                <td className="py-3.5 px-5 text-slate-300">{inc.zone}</td>
                <td className={`py-3.5 px-5 text-xs ${PRIORITY_STYLES[inc.priority]}`}>
                  <span>{inc.priority}</span>
                  {intel.isEscalated && (
                    <span className="ml-1.5 inline-flex rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                      Escalated
                    </span>
                  )}
                  {intel.isOverdue && (
                    <span className="ml-1.5 inline-flex rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      Overdue
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-5"><StatusBadge status={inc.status} /></td>
                <td className="py-3.5 px-5 text-right text-xs text-slate-400">{inc.time}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile list */}
      <div className="md:hidden divide-y divide-slate-800">
        {filtered.map((inc) => (
          <div
            key={inc.id}
            className="p-4 space-y-2 cursor-pointer hover:bg-slate-800/30"
            onClick={() => openIncidentModal(inc)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openIncidentModal(inc);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Open incident ${inc.id}, ${inc.type}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-slate-400">{inc.id}</span>
              <StatusBadge status={inc.status} />
            </div>
            <p className="text-sm font-medium text-slate-100">{inc.type}</p>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{inc.zone} â€¢ <span className={PRIORITY_STYLES[inc.priority]}>{inc.priority}</span></span>
              <span>{inc.time}</span>
            </div>
          </div>
        ))}
      </div>
        </>
      )}

      {/* Detail modal */}
      {selected && (
        <Modal
          isOpen={!!selected}
          onClose={closeIncidentModal}
          title={`Incident ${selected.id}`}
        >
          <div className="space-y-4">
            <p><strong>Type:</strong> {selected.type}</p>
            <p><strong>Zone:</strong> {selected.zone}</p>
            {selected.locationName && (
              <p><strong>Location:</strong> {selected.locationName}</p>
            )}
            <p><strong>Severity:</strong> <span className={PRIORITY_STYLES[selected.priority]}>{selected.priority}</span></p>
            <p><strong>Current Status:</strong> {STATUS_LABELS[selected.status] || selected.status}</p>
            <p><strong>Reported:</strong> {selected.time || 'Just now'}</p>
            <p>
              <strong>Assigned Responder:</strong> {selected.responder || 'Unassigned'}
              {selected.assignmentStatus ? ` (${selected.assignmentStatus.replaceAll('_', ' ')})` : ''}
            </p>
            <IncidentTimeline incident={selected} />
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-xs text-slate-500 mb-1">Description</p>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selected.description || 'No description provided.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <label className="text-xs text-slate-400 flex flex-col gap-1">
                Status
                <select
                  value={effectiveDraftStatus}
                  onChange={(e) => {
                    setDraftStatus(e.target.value);
                    setSaveConfirmed(false);
                  }}
                  className="rounded bg-slate-800 text-slate-200 text-sm p-1.5"
                >
                  {Object.entries(STATUS_LABELS).map(([key, label]) => {
                    const allowed = isValidIncidentTransition(selected.status, key, 'admin');
                    return allowed ? <option key={key} value={key}>{label}</option> : null;
                  })}
                </select>
              </label>
              <label className="text-xs text-slate-400 flex flex-col gap-1">
                Responder
                <select
                  value={effectiveDraftResponder}
                  onChange={(e) => {
                    setDraftResponder(e.target.value);
                    setSaveConfirmed(false);
                  }}
                  className="rounded bg-slate-800 text-slate-200 text-sm p-1.5"
                >
                  <option value="">Unassigned</option>
                  {responders.map((r) => {
                    const optionValue = r.id || r.label;
                    const taskCount = Array.isArray(r.assignedIncidentIds) ? r.assignedIncidentIds.length : 0;
                    const statusText = r.availability === 'NORMAL' ? 'Available' : (r.availability || 'Busy');
                    const optionLabel = r.name
                      ? `${r.name} — ${r.zone || 'Unassigned'} (${taskCount} tasks, ${statusText})`
                      : `${r.label} (${r.count})`;
                    return (
                      <option key={optionValue} value={optionValue}>
                        {optionLabel}
                      </option>
                    );
                  })}
                </select>
              </label>
            </div>
            {volunteerLoadError && (
              <p className="text-xs text-amber-400">
                Volunteer list warning: {volunteerLoadError}
              </p>
            )}
            {saveError && (
              <p role="alert" className="text-xs text-red-400 font-medium">
                {saveError}
              </p>
            )}
            {saveConfirmed && (
              <p className="text-xs text-emerald-400 font-medium">
                Prototype changes updated in this dashboard session.
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={closeIncidentModal} disabled={isSaving}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={isSaving}
                disabled={isSaving}
                onClick={async () => {
                  if (!selected) {
                    setSaveError('This incident is no longer available.');
                    setSaveConfirmed(false);
                    return;
                  }
                  if (!isValidIncidentTransition(selected.status, effectiveDraftStatus, 'admin')) {
                    setSaveError('This status change is not allowed.');
                    setSaveConfirmed(false);
                    return;
                  }
                  setSaveError('');
                  setSaveConfirmed(false);

                  if (
                    onAssignVolunteer &&
                    selected.status === 'OPEN' &&
                    effectiveDraftResponder &&
                    effectiveDraftResponder !== 'Unassigned'
                  ) {
                    setIsSaving(true);
                    try {
                      await onAssignVolunteer(selected.id, effectiveDraftResponder);
                      setSaveConfirmed(true);
                    } catch (error) {
                      setSaveError(error?.message || 'Unable to assign volunteer.');
                    } finally {
                      setIsSaving(false);
                    }
                    return;
                  }

                  updateIncident(selected.id, {
                    status: effectiveDraftStatus,
                    responder: effectiveDraftResponder,
                  });
                  setSaveConfirmed(true);
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create incident modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Log New Incident (Prototype)"
      >
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setCreateError('');

            const validation = validateIncidentSubmission(newForm);
            if (!validation.isValid) {
              setNewErrors(validation.errors);
              return;
            }

            try {
              const refId = generateUniquePrototypeReference(incidents);

              const incidentData = normalizeIncident({
                  id: refId,
                  prototypeReference: refId,
                  type: validation.value.category,
                  category: validation.value.category,
                  priority: validation.value.priority,
                  zone: validation.value.location.match(/Zone\s+[A-D]/i)?.[0]?.toUpperCase() || null,
                  locationName: validation.value.location,
                  description: validation.value.description,
                  status: 'OPEN',
                  responder: '',
                  time: 'Just now',
                  assignmentStatus: 'AVAILABLE',
                  createdAt: new Date().toISOString(),
                });

              // Apply coordinates after normalization so they are preserved even if
              // normalizeIncident only returns its known display fields.
              await addIncident({ ...incidentData, coordinates: gpsCoordinates });

              setNewForm({ category: '', priority: 'Medium', location: '', description: '' });
              setGpsCoordinates(null);
              setNewErrors({});
              setIsCreateOpen(false);
            } catch (error) {
              console.error('Incident creation failed:', error);
              setCreateError(error?.message || 'Could not save the incident. Please try again.');
            }
          }}
          noValidate
        >
          <div>
            <label htmlFor="admin-inc-category" className="mb-1 block text-xs font-medium text-slate-300">
              Category
            </label>
            <select
              id="admin-inc-category"
              value={newForm.category}
              onChange={(e) => setNewForm((c) => ({ ...c, category: e.target.value }))}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2"
            >
              <option value="">Select category</option>
              {INCIDENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            {newErrors.category && <p className="mt-1 text-xs text-red-400">{newErrors.category}</p>}
          </div>
          <div>
            <label htmlFor="admin-inc-priority" className="mb-1 block text-xs font-medium text-slate-300">
              Priority
            </label>
            <select
              id="admin-inc-priority"
              value={newForm.priority}
              onChange={(e) => setNewForm((c) => ({ ...c, priority: e.target.value }))}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2"
            >
              {INCIDENT_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-inc-location" className="mb-1 block text-xs font-medium text-slate-300">
              Location / Zone
            </label>
            <input
              id="admin-inc-location"
              type="text"
              placeholder="e.g. Zone A â€” Main Ghat"
              value={newForm.location}
              onChange={(e) => setNewForm((c) => ({ ...c, location: e.target.value }))}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2"
            />
            {newErrors.location && <p className="mt-1 text-xs text-red-400">{newErrors.location}</p>}
          </div>
          <div className="space-y-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCreateError('');
                if (!navigator.geolocation) {
                  setCreateError('GPS location is not supported by this browser.');
                  return;
                }
                navigator.geolocation.getCurrentPosition(
                  ({ coords }) => {
                    setGpsCoordinates([coords.longitude, coords.latitude]);
                    setCreateError('');
                  },
                  (error) => {
                    setGpsCoordinates(null);
                    setCreateError(error.message || 'Could not get GPS location. Allow location permission and try again.');
                  },
                  { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
                );
              }}
            >
              {gpsCoordinates ? 'Update GPS Location' : 'Use Current GPS Location'}
            </Button>
            {gpsCoordinates ? (
              <p className="text-xs text-emerald-400">GPS captured: {gpsCoordinates[1].toFixed(5)}, {gpsCoordinates[0].toFixed(5)}</p>
            ) : (
              <p className="text-xs text-slate-400">Optional: capture GPS to show this incident on the live map.</p>
            )}
          </div>
          <div>
            <label htmlFor="admin-inc-description" className="mb-1 block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="admin-inc-description"
              rows={3}
              placeholder="Describe the incident"
              value={newForm.description}
              onChange={(e) => setNewForm((c) => ({ ...c, description: e.target.value }))}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2"
            />
            {newErrors.description && <p className="mt-1 text-xs text-red-400">{newErrors.description}</p>}
          </div>
          {createError && (
            <p role="alert" className="text-xs text-red-400 font-medium">
              {createError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Incident
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

