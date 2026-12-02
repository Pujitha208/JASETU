import { useState, useMemo } from 'react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { sortIncidents } from '../../lib/prototypeIncidentStore';
import { isValidIncidentTransition } from '../../lib/incidentLifecycle';


// Helper mapping between mock status values and user‑facing status labels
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

export default function IncidentManagementSection({ incidents, responders, onUpdateIncident }) {
  const [filterSeverity, setFilterSeverity] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [selectedId, setSelectedId] = useState(null);
  // draftStatus/draftResponder are null when no user edit has been made since
  // opening the modal. The UI falls back to selected.status/selected.responder
  // when they are null, so external context updates are always reflected.
  const [draftStatus, setDraftStatus] = useState(null);
  const [draftResponder, setDraftResponder] = useState(null);
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [saveError, setSaveError] = useState('');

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
    const matches = incidents.filter((inc) => {
      const matchesSeverity = filterSeverity === 'All' || inc.priority === filterSeverity;
      const matchesStatus =
        filterStatus === 'All' || STATUS_LABELS[inc.status] === filterStatus;
      const normalizedSearch = search.trim().toLowerCase();
      const matchesSearch =
        String(inc.id || '').toLowerCase().includes(normalizedSearch) ||
        String(inc.type || '').toLowerCase().includes(normalizedSearch) ||
        String(inc.zone || '').toLowerCase().includes(normalizedSearch);
      return matchesSeverity && matchesStatus && matchesSearch;
    });
    return sortIncidents(matches, sortBy);
  }, [incidents, filterSeverity, filterStatus, search, sortBy]);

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
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded bg-slate-800 text-slate-200 text-sm p-2 sm:w-auto"
            />
          </div>
        </div>
      }
      bodyClassName="p-0"
    >
      {filtered.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-400">
          No incidents match the current filters.
        </div>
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
            {filtered.map((inc) => (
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
                <td className={`py-3.5 px-5 text-xs ${PRIORITY_STYLES[inc.priority]}`}> {inc.priority} </td>
                <td className="py-3.5 px-5"><StatusBadge status={inc.status} /></td>
                <td className="py-3.5 px-5 text-right text-xs text-slate-400">{inc.time}</td>
              </tr>
            ))}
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
              <span>{inc.zone} • <span className={PRIORITY_STYLES[inc.priority]}>{inc.priority}</span></span>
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
            <p><strong>Reported:</strong> {selected.time}</p>
            <p><strong>Assigned Responder:</strong> {selected.responder || 'Unassigned'}</p>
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
                  {responders.map((r) => (
                    <option key={r.label} value={r.label}>{r.label} ({r.count})</option>
                  ))}
                </select>
              </label>
            </div>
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
              <Button variant="secondary" onClick={closeIncidentModal}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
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
    </Card>
  );
}
