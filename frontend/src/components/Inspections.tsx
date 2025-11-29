import React, { useEffect, useMemo, useState } from 'react'
import {
  createInspection,
  deleteInspection,
  fetchInspectionReport,
  fetchInspections,
  fetchTrips,
  fetchVehicles,
  getUploadUrl,
  updateInspection,
} from '../api'
import { Modal } from './Modal'

const inspectionTypes = ['pre-trip', 'post-trip', 'periodic', 'incident'] as const
const inspectionStatuses = ['passed', 'failed', 'conditional'] as const

function statusColors(status: string) {
  switch (status) {
    case 'passed': return { bg: '#ecfdf3', pill: '#16a34a' }
    case 'conditional': return { bg: '#fef3c7', pill: '#f59e0b' }
    case 'failed':
    default: return { bg: '#fee2e2', pill: '#dc2626' }
  }
}

export function Inspections() {
  const [inspections, setInspections] = useState<any[]>([])
  const [meta, setMeta] = useState<{ total?: number }>({})
  const [vehicles, setVehicles] = useState<any[]>([])
  const [trips, setTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [filters, setFilters] = useState({ status: 'all', type: 'all' })
  const [photoFiles, setPhotoFiles] = useState<File[]>([])
  const [videoFiles, setVideoFiles] = useState<File[]>([])
  const [selectedInspection, setSelectedInspection] = useState<any | null>(null)
  const [editInspection, setEditInspection] = useState({
    date: '',
    type: inspectionTypes[0],
    status: inspectionStatuses[0],
    odometerKm: '',
    notes: '',
    issuesText: '',
  })
  const [exportRange, setExportRange] = useState({ startDate: '', endDate: '' })
  const [exporting, setExporting] = useState(false)
  const [form, setForm] = useState({
    vehicleId: '',
    tripId: '',
    date: new Date().toISOString().split('T')[0],
    type: inspectionTypes[0],
    status: inspectionStatuses[0],
    odometerKm: '',
    notes: '',
    issuesText: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [{ data: inspectionsData = [], total }, vehiclesData, tripsData] = await Promise.all([
        fetchInspections(),
        fetchVehicles(),
        fetchTrips(),
      ])
      setInspections(inspectionsData)
      setMeta({ total })
      setVehicles(vehiclesData)
      setTrips(tripsData)
      setError('')
      return inspectionsData
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setLoading(false)
    }
  }

  const filteredInspections = useMemo(() => {
    return inspections.filter(i => {
      const statusMatch = filters.status === 'all' || i.status === filters.status
      const typeMatch = filters.type === 'all' || i.type === filters.type
      return statusMatch && typeMatch
    })
  }, [inspections, filters])

  const vehicleLookup = useMemo(() => {
    const map = new Map<number, any>()
    vehicles.forEach(v => map.set(v.id, v))
    return map
  }, [vehicles])

  const tripLookup = useMemo(() => {
    const map = new Map<number, any>()
    trips.forEach(t => map.set(t.id, t))
    return map
  }, [trips])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.vehicleId) {
      setError('Vehicle is required')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        vehicleId: Number(form.vehicleId),
        tripId: form.tripId ? Number(form.tripId) : undefined,
        date: form.date,
        type: form.type as typeof inspectionTypes[number],
        odometerKm: form.odometerKm ? Number(form.odometerKm) : undefined,
        status: form.status as typeof inspectionStatuses[number],
        notes: form.notes || undefined,
        issues: form.issuesText
          ? form.issuesText
              .split('\n')
              .map(line => line.trim())
              .filter(Boolean)
          : undefined,
      }
      await createInspection({
        ...payload,
        photos: photoFiles,
        videos: videoFiles,
      })
      setShowForm(false)
      setForm({
        vehicleId: '',
        tripId: '',
        date: new Date().toISOString().split('T')[0],
        type: inspectionTypes[0],
        status: inspectionStatuses[0],
        odometerKm: '',
        notes: '',
        issuesText: '',
      })
      setPhotoFiles([])
      setVideoFiles([])
      await loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  function openDetail(insp: any) {
    setSelectedInspection(insp)
    setEditInspection({
      date: insp.date ? insp.date.slice(0, 10) : new Date().toISOString().split('T')[0],
      type: insp.type || inspectionTypes[0],
      status: insp.status || inspectionStatuses[0],
      odometerKm: insp.odometerKm != null ? String(insp.odometerKm) : '',
      notes: insp.notes || '',
      issuesText: Array.isArray(insp.issues) ? insp.issues.join('\n') : '',
    })
  }

  async function handleUpdateSelected(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedInspection) return
    setSaving(true)
    setError('')
    try {
      await updateInspection(selectedInspection.id, {
        date: editInspection.date,
        type: editInspection.type as typeof inspectionTypes[number],
        status: editInspection.status as typeof inspectionStatuses[number],
        odometerKm: editInspection.odometerKm ? Number(editInspection.odometerKm) : undefined,
        notes: editInspection.notes || undefined,
        issues: editInspection.issuesText
          ? editInspection.issuesText.split('\n').map(line => line.trim()).filter(Boolean)
          : undefined,
      })
      const latestList = await loadData()
      const latest = latestList?.find?.((i: any) => i.id === selectedInspection.id)
      setSelectedInspection(latest || null)
      if (latest) {
        setEditInspection({
          date: latest.date ? latest.date.slice(0, 10) : editInspection.date,
          type: latest.type || editInspection.type,
          status: latest.status || editInspection.status,
          odometerKm: latest.odometerKm != null ? String(latest.odometerKm) : '',
          notes: latest.notes || '',
          issuesText: Array.isArray(latest.issues) ? latest.issues.join('\n') : '',
        })
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteSelected() {
    if (!selectedInspection) return
    if (!window.confirm('Delete this inspection record?')) return
    setSaving(true)
    setError('')
    try {
      await deleteInspection(selectedInspection.id)
      setSelectedInspection(null)
      await loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleExport() {
    if (!exportRange.startDate || !exportRange.endDate) {
      setError('Start and end date are required for export')
      return
    }
    setExporting(true)
    setError('')
    try {
      const report = await fetchInspectionReport({
        startDate: exportRange.startDate,
        endDate: exportRange.endDate,
        type: filters.type === 'all' ? undefined : filters.type,
        status: filters.status === 'all' ? undefined : filters.status,
      })
      const rows = (report?.inspections || []).map((item: any) => ({
        date: item.date,
        vehicle: item.Vehicle?.plateNumber || '',
        type: item.type,
        status: item.status,
        odometerKm: item.odometerKm ?? '',
        inspector: item.Inspector?.name || '',
        issues: Array.isArray(item.issues) ? item.issues.join('; ') : '',
      }))
      if (!rows.length) {
        setError('No inspections found for that range')
      } else {
        downloadCsv(rows, 'inspections-report.csv')
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ marginBottom: 4 }}>Inspections</h2>
          <div className="muted" style={{ fontSize: 13 }}>
            Record pre- and post-trip inspections with media evidence.
          </div>
          {meta.total != null && <div className="muted" style={{ fontSize: 12 }}>Total inspections: {meta.total}</div>}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select className="select" value={filters.type} onChange={e => setFilters(prev => ({ ...prev, type: e.target.value }))}>
            <option value="all">All types</option>
            {inspectionTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select className="select" value={filters.status} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}>
            <option value="all">All statuses</option>
            {inspectionStatuses.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button className="btn" onClick={() => { setError(''); setShowForm(true) }}>New inspection</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Export start</label>
          <input className="input" type="date" value={exportRange.startDate} onChange={e => setExportRange(prev => ({ ...prev, startDate: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Export end</label>
          <input className="input" type="date" value={exportRange.endDate} onChange={e => setExportRange(prev => ({ ...prev, endDate: e.target.value }))} />
        </div>
        <button className="btn" style={{ height: 42 }} onClick={handleExport} disabled={exporting} >
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {error && <div style={{ color: '#b00020', marginTop: 12 }}>{error}</div>}

      {loading ? (
        <div className="card" style={{ marginTop: 16 }}>Loading inspections...</div>
      ) : (
        <div className="grid" style={{ marginTop: 16 }}>
          {filteredInspections.map(insp => {
            const tones = statusColors(insp.status)
            const vehicle = vehicleLookup.get(insp.vehicleId)
            const trip = insp.tripId ? tripLookup.get(insp.tripId) : null
            return (
              <div key={insp.id} className="card" style={{ background: tones.bg, cursor: 'pointer' }} onClick={() => openDetail(insp)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{insp.type?.replace('-', ' ') || 'Inspection'}</div>
                  <span style={{ background: tones.pill, color: '#fff', padding: '4px 10px', borderRadius: 999, fontSize: 12, textTransform: 'capitalize' }}>
                    {insp.status}
                  </span>
                </div>
                <div className="muted" style={{ fontSize: 13, marginBottom: 8 }}>{new Date(insp.date).toLocaleDateString()}</div>
                <div style={{ marginBottom: 6 }}>
                  <strong>Vehicle:</strong> {vehicle ? `${vehicle.plateNumber} • ${vehicle.make} ${vehicle.model}` : `#${insp.vehicleId}`}
                </div>
                {trip && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Trip:</strong> {trip.route || trip.date} (#{trip.id})
                  </div>
                )}
                {insp.odometerKm != null && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Odometer:</strong> {insp.odometerKm.toLocaleString()} km
                  </div>
                )}
                {insp.notes && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Notes:</strong> {insp.notes}
                  </div>
                )}
                {Array.isArray(insp.issues) && insp.issues.length > 0 && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Issues:</strong>
                    <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
                      {insp.issues.map((issue: string, idx: number) => (
                        <li key={idx} style={{ fontSize: 13 }}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {insp.Inspector && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Inspector:</strong> {insp.Inspector.name || insp.Inspector.email || `#${insp.Inspector.id}`}
                  </div>
                )}
                {Array.isArray(insp.photos) && insp.photos.length > 0 && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Photos:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                      {insp.photos.map((url: string, idx: number) => (
                        <a key={url + idx} href={getUploadUrl(url) || '#'} target="_blank" rel="noopener noreferrer" className="muted" style={{ fontSize: 13 }}>
                          📷 Photo {idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {Array.isArray(insp.videos) && insp.videos.length > 0 && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Videos:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                      {insp.videos.map((url: string, idx: number) => (
                        <a key={url + idx} href={getUploadUrl(url) || '#'} target="_blank" rel="noopener noreferrer" className="muted" style={{ fontSize: 13 }}>
                          🎥 Video {idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!loading && filteredInspections.length === 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>No inspections found</div>
          <div className="muted">Log your first inspection to start tracking vehicle readiness.</div>
        </div>
      )}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Record inspection">
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          {error && (
            <div style={{ color: '#b00020', background: '#fee', padding: 10, borderRadius: 8 }}>
              {error}
            </div>
          )}
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Vehicle *</label>
            <select className="select" value={form.vehicleId} onChange={e => setForm(prev => ({ ...prev, vehicleId: e.target.value }))} required>
              <option value="">Select vehicle</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} — {v.make} {v.model}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Trip (optional)</label>
            <select className="select" value={form.tripId} onChange={e => setForm(prev => ({ ...prev, tripId: e.target.value }))}>
              <option value="">Not linked to trip</option>
              {trips
                .filter(t => !form.vehicleId || t.vehicleId === Number(form.vehicleId))
                .map(t => (
                  <option key={t.id} value={t.id}>
                    #{t.id} • {t.route || t.date} ({new Date(t.date).toLocaleDateString()})
                  </option>
                ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Date *</label>
              <input className="input" type="date" value={form.date} onChange={e => setForm(prev => ({ ...prev, date: e.target.value }))} required />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Odometer (km)</label>
              <input className="input" type="number" min={0} value={form.odometerKm} onChange={e => setForm(prev => ({ ...prev, odometerKm: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Type *</label>
              <select className="select" value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value as any }))}>
                {inspectionTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Status *</label>
              <select className="select" value={form.status} onChange={e => setForm(prev => ({ ...prev, status: e.target.value as any }))}>
                {inspectionStatuses.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Notes</label>
            <textarea className="input" rows={3} value={form.notes} onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))} placeholder="Describe findings..." />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Issues (one per line)</label>
            <textarea className="input" rows={3} value={form.issuesText} onChange={e => setForm(prev => ({ ...prev, issuesText: e.target.value }))} placeholder="Brake lights faulty&#10;Low tire pressure" />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Photos</label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={e => setPhotoFiles(Array.from(e.target.files || []))}
              style={{ width: '100%', padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
            />
            {photoFiles.length > 0 && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{photoFiles.length} file(s) selected</div>}
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Videos</label>
            <input
              type="file"
              multiple
              accept="video/*"
              onChange={e => setVideoFiles(Array.from(e.target.files || []))}
              style={{ width: '100%', padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
            />
            {videoFiles.length > 0 && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{videoFiles.length} file(s) selected</div>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <button type="button" className="btn" style={{ background: '#9ca3af', boxShadow: 'none' }} onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving} style={{ opacity: saving ? 0.7 : 1 }}>
              {saving ? 'Saving...' : 'Save inspection'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!selectedInspection} onClose={() => setSelectedInspection(null)} title="Inspection details">
        {selectedInspection && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="card" style={{ background: '#f8fafc' }}>
              <div style={{ fontWeight: 600 }}>Summary</div>
              <div className="muted" style={{ fontSize: 13 }}>Vehicle: {vehicleLookup.get(selectedInspection.vehicleId)?.plateNumber || `#${selectedInspection.vehicleId}`}</div>
              <div className="muted" style={{ fontSize: 13 }}>Trip: {selectedInspection.tripId || '—'}</div>
              <div className="muted" style={{ fontSize: 13 }}>Inspector: {selectedInspection.Inspector?.name || selectedInspection.Inspector?.email || '—'}</div>
            </div>

            <form onSubmit={handleUpdateSelected} className="grid" style={{ gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Date</label>
                <input className="input" type="date" value={editInspection.date} onChange={e => setEditInspection(prev => ({ ...prev, date: e.target.value }))} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Type</label>
                  <select className="select" value={editInspection.type} onChange={e => setEditInspection(prev => ({ ...prev, type: e.target.value as any }))}>
                    {inspectionTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Status</label>
                  <select className="select" value={editInspection.status} onChange={e => setEditInspection(prev => ({ ...prev, status: e.target.value as any }))}>
                    {inspectionStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Odometer (km)</label>
                <input className="input" type="number" value={editInspection.odometerKm} onChange={e => setEditInspection(prev => ({ ...prev, odometerKm: e.target.value }))} min={0} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Notes</label>
                <textarea className="input" rows={3} value={editInspection.notes} onChange={e => setEditInspection(prev => ({ ...prev, notes: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Issues (one per line)</label>
                <textarea className="input" rows={3} value={editInspection.issuesText} onChange={e => setEditInspection(prev => ({ ...prev, issuesText: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <button type="button" className="btn" style={{ background: '#dc2626' }} onClick={handleDeleteSelected} disabled={saving}>
                  Delete
                </button>
                <button type="submit" className="btn" disabled={saving} style={{ flex: 1 }}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>

            {Array.isArray(selectedInspection.photos) && selectedInspection.photos.length > 0 && (
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Photos</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {selectedInspection.photos.map((url: string, idx: number) => (
                    <a key={url + idx} href={getUploadUrl(url) || '#'} target="_blank" rel="noreferrer" className="muted">📷 Photo {idx + 1}</a>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(selectedInspection.videos) && selectedInspection.videos.length > 0 && (
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Videos</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {selectedInspection.videos.map((url: string, idx: number) => (
                    <a key={url + idx} href={getUploadUrl(url) || '#'} target="_blank" rel="noreferrer" className="muted">🎥 Video {idx + 1}</a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function downloadCsv(rows: Record<string, any>[], filename: string) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [headers.join(',')]
    .concat(rows.map(row => headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')))
    .join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}


