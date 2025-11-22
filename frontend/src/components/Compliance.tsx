import React, { useEffect, useMemo, useState } from 'react'
import {
  createCompliance,
  deleteCompliance,
  fetchCompliance,
  fetchComplianceReport,
  fetchVehicles,
  getUploadUrl,
  updateCompliance,
} from '../api'
import { Modal } from './Modal'

const complianceTypes = [
  'license_expiry',
  'insurance_expiry',
  'violation',
  'accident',
  'license_suspension',
] as const

const severities = ['low', 'medium', 'high', 'critical'] as const
const statuses = ['active', 'warning', 'resolved'] as const

function severityTone(severity: string) {
  switch (severity) {
    case 'low': return { bg: '#f0fdf4', pill: '#16a34a' }
    case 'medium': return { bg: '#fefce8', pill: '#d97706' }
    case 'high': return { bg: '#fef2f2', pill: '#dc2626' }
    case 'critical':
    default: return { bg: '#fee2e2', pill: '#b91c1c' }
  }
}

function statusText(status: string) {
  switch (status) {
    case 'warning': return 'Warning'
    case 'resolved': return 'Resolved'
    default: return 'Active'
  }
}

export function Compliance() {
  const [records, setRecords] = useState<any[]>([])
  const [meta, setMeta] = useState<{ total?: number }>({})
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [filters, setFilters] = useState({ severity: 'all', status: 'all' })
  const [documents, setDocuments] = useState<File[]>([])
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null)
  const [editRecord, setEditRecord] = useState({
    severity: severities[1],
    status: statuses[0],
    description: '',
    expiryDate: '',
  })
  const [exportRange, setExportRange] = useState({ startDate: '', endDate: '' })
  const [exporting, setExporting] = useState(false)
  const [form, setForm] = useState({
    vehicleId: '',
    driverId: '',
    type: complianceTypes[0],
    date: new Date().toISOString().split('T')[0],
    expiryDate: '',
    description: '',
    severity: severities[1],
    status: statuses[0],
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [{ data = [], total }, vehiclesData] = await Promise.all([
        fetchCompliance(),
        fetchVehicles(),
      ])
      setRecords(data)
      setMeta({ total })
      setVehicles(vehiclesData)
      setError('')
      return data
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
      return undefined
    } finally {
      setLoading(false)
    }
  }

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const severityMatch = filters.severity === 'all' || r.severity === filters.severity
      const statusMatch = filters.status === 'all' || r.status === filters.status
      return severityMatch && statusMatch
    })
  }, [records, filters])

  const vehicleLookup = useMemo(() => {
    const map = new Map<number, any>()
    vehicles.forEach(v => map.set(v.id, v))
    return map
  }, [vehicles])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createCompliance({
        vehicleId: form.vehicleId ? Number(form.vehicleId) : undefined,
        driverId: form.driverId ? Number(form.driverId) : undefined,
        type: form.type as typeof complianceTypes[number],
        date: form.date,
        expiryDate: form.expiryDate || undefined,
        description: form.description || undefined,
        severity: form.severity as typeof severities[number],
        status: form.status as typeof statuses[number],
        documents,
      })
      setShowForm(false)
      setDocuments([])
      setForm({
        vehicleId: '',
        driverId: '',
        type: complianceTypes[0],
        date: new Date().toISOString().split('T')[0],
        expiryDate: '',
        description: '',
        severity: severities[1],
        status: statuses[0],
      })
      await loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleResolve(id: number) {
    try {
      setError('')
      await updateCompliance(id, { status: 'resolved' })
      await loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  function openRecordDetail(rec: any) {
    setSelectedRecord(rec)
    setEditRecord({
      severity: rec.severity || severities[1],
      status: rec.status || statuses[0],
      description: rec.description || '',
      expiryDate: rec.expiryDate || '',
    })
  }

  async function handleUpdateRecord(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRecord) return
    setSaving(true)
    setError('')
    try {
      await updateCompliance(selectedRecord.id, {
        severity: editRecord.severity as typeof severities[number],
        status: editRecord.status as typeof statuses[number],
        description: editRecord.description || undefined,
        expiryDate: editRecord.expiryDate || undefined,
      })
      const latest = await loadData()
      const refreshed = latest?.find?.((r: any) => r.id === selectedRecord.id)
      setSelectedRecord(refreshed || null)
      if (refreshed) {
        setEditRecord({
          severity: refreshed.severity,
          status: refreshed.status,
          description: refreshed.description || '',
          expiryDate: refreshed.expiryDate || '',
        })
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteRecord() {
    if (!selectedRecord) return
    if (!window.confirm('Delete this compliance record?')) return
    setSaving(true)
    setError('')
    try {
      await deleteCompliance(selectedRecord.id)
      setSelectedRecord(null)
      await loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleExportCompliance() {
    if (!exportRange.startDate || !exportRange.endDate) {
      setError('Start and end date are required to export compliance report')
      return
    }
    setExporting(true)
    setError('')
    try {
      const report = await fetchComplianceReport({
        startDate: exportRange.startDate,
        endDate: exportRange.endDate,
        status: filters.status === 'all' ? undefined : filters.status,
        severity: filters.severity === 'all' ? undefined : filters.severity,
      })
      const rows = (report?.compliance || []).map((item: any) => ({
        date: item.date,
        vehicle: item.Vehicle?.plateNumber || '',
        type: item.type,
        severity: item.severity,
        status: item.status,
        driver: item.Driver?.name || '',
        description: item.description || '',
      }))
      if (!rows.length) {
        setError('No compliance records found for that range')
      } else {
        downloadCsv(rows, 'compliance-report.csv')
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
          <h2 style={{ marginBottom: 4 }}>Compliance & Incidents</h2>
          <div className="muted" style={{ fontSize: 13 }}>
            Track violations, expiries, and compliance status for the fleet.
          </div>
          {meta.total != null && <div className="muted" style={{ fontSize: 12 }}>Total records: {meta.total}</div>}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select className="select" value={filters.severity} onChange={e => setFilters(prev => ({ ...prev, severity: e.target.value }))}>
            <option value="all">All severities</option>
            {severities.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="select" value={filters.status} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}>
            <option value="all">All statuses</option>
            {statuses.map(s => (
              <option key={s} value={s}>{statusText(s)}</option>
            ))}
          </select>
          <button className="btn" onClick={() => { setError(''); setShowForm(true) }}>Log compliance</button>
        </div>
      </div>

      {error && <div style={{ color: '#b00020', marginTop: 12 }}>{error}</div>}

      <div className="card" style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Export start</label>
          <input className="input" type="date" value={exportRange.startDate} onChange={e => setExportRange(prev => ({ ...prev, startDate: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Export end</label>
          <input className="input" type="date" value={exportRange.endDate} onChange={e => setExportRange(prev => ({ ...prev, endDate: e.target.value }))} />
        </div>
        <button className="btn" style={{ height: 42 }} onClick={handleExportCompliance} disabled={exporting}>
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ marginTop: 16 }}>Loading compliance records...</div>
      ) : (
        <div className="grid" style={{ marginTop: 16 }}>
          {filteredRecords.map(rec => {
            const tones = severityTone(rec.severity)
            const vehicle = rec.vehicleId ? vehicleLookup.get(rec.vehicleId) : null
            return (
              <div key={rec.id} className="card" style={{ background: tones.bg, cursor: 'pointer' }} onClick={() => openRecordDetail(rec)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>{rec.type?.replace('_', ' ') || 'Compliance'}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ background: tones.pill, color: '#fff', padding: '4px 10px', borderRadius: 999, fontSize: 12 }}>
                      {rec.severity}
                    </span>
                    <span
                      style={{
                        background: rec.status === 'resolved' ? '#bfdbfe' : rec.status === 'warning' ? '#fef3c7' : '#fee2e2',
                        color: '#111',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        textTransform: 'capitalize',
                      }}
                    >
                      {rec.status}
                    </span>
                  </div>
                </div>
                <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>{new Date(rec.date).toLocaleDateString()}</div>
                {vehicle && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Vehicle:</strong> {vehicle.plateNumber} — {vehicle.make} {vehicle.model}
                  </div>
                )}
                {rec.driverId && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Driver:</strong> {rec.Driver?.name || `#${rec.driverId}`}
                  </div>
                )}
                {rec.description && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Description:</strong> {rec.description}
                  </div>
                )}
                {rec.expiryDate && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Expiry:</strong> {new Date(rec.expiryDate).toLocaleDateString()}
                  </div>
                )}
                {rec.status === 'resolved' && rec.resolvedAt && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Resolved:</strong> {new Date(rec.resolvedAt).toLocaleString()}
                    {rec.Resolver && (
                      <span className="muted" style={{ marginLeft: 6 }}>by {rec.Resolver.name || rec.Resolver.email}</span>
                    )}
                  </div>
                )}
                {Array.isArray(rec.documents) && rec.documents.length > 0 && (
                  <div style={{ marginBottom: 6 }}>
                    <strong>Documents:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                      {rec.documents.map((url: string, idx: number) => (
                        <a key={url + idx} href={getUploadUrl(url) || '#'} target="_blank" rel="noopener noreferrer" className="muted" style={{ fontSize: 13 }}>
                          📄 File {idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {rec.status !== 'resolved' && (
                  <div style={{ marginTop: 12 }}>
                    <button
                      className="btn"
                      style={{ background: '#16a34a' }}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleResolve(rec.id)
                      }}
                    >
                      Mark resolved
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!loading && filteredRecords.length === 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>No compliance records</div>
          <div className="muted">Log incidents, expiries, or violations to track fleet compliance.</div>
        </div>
      )}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Log compliance record">
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          {error && (
            <div style={{ color: '#b00020', background: '#fee', padding: 10, borderRadius: 8 }}>
              {error}
            </div>
          )}
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Vehicle</label>
            <select className="select" value={form.vehicleId} onChange={e => setForm(prev => ({ ...prev, vehicleId: e.target.value }))}>
              <option value="">Not linked to a vehicle</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} — {v.make} {v.model}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Driver ID</label>
            <input className="input" type="number" min={0} value={form.driverId} onChange={e => setForm(prev => ({ ...prev, driverId: e.target.value }))} placeholder="Optional" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Type *</label>
              <select className="select" value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value as any }))}>
                {complianceTypes.map(t => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Severity *</label>
              <select className="select" value={form.severity} onChange={e => setForm(prev => ({ ...prev, severity: e.target.value as any }))}>
                {severities.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Date *</label>
              <input className="input" type="date" value={form.date} onChange={e => setForm(prev => ({ ...prev, date: e.target.value }))} required />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Expiry date</label>
              <input className="input" type="date" value={form.expiryDate} onChange={e => setForm(prev => ({ ...prev, expiryDate: e.target.value }))} />
            </div>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Status *</label>
            <select className="select" value={form.status} onChange={e => setForm(prev => ({ ...prev, status: e.target.value as any }))}>
              {statuses.map(s => (
                <option key={s} value={s}>{statusText(s)}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Description</label>
            <textarea className="input" rows={3} value={form.description} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} placeholder="Explain the incident or compliance issue" />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Documents</label>
            <input
              type="file"
              multiple
              onChange={e => setDocuments(Array.from(e.target.files || []))}
              style={{ width: '100%', padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
            />
            {documents.length > 0 && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{documents.length} file(s) selected</div>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <button type="button" className="btn" style={{ background: '#9ca3af', boxShadow: 'none' }} onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving} style={{ opacity: saving ? 0.7 : 1 }}>
              {saving ? 'Saving...' : 'Save record'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!selectedRecord} onClose={() => setSelectedRecord(null)} title="Compliance details">
        {selectedRecord && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="card" style={{ background: '#f8fafc' }}>
              <div style={{ fontWeight: 600 }}>Incident summary</div>
              <div className="muted" style={{ fontSize: 13 }}>Vehicle: {selectedRecord.vehicleId ? vehicleLookup.get(selectedRecord.vehicleId)?.plateNumber : 'N/A'}</div>
              <div className="muted" style={{ fontSize: 13 }}>Driver: {selectedRecord.Driver?.name || selectedRecord.driverId || 'N/A'}</div>
              <div className="muted" style={{ fontSize: 13 }}>Date: {new Date(selectedRecord.date).toLocaleDateString()}</div>
            </div>

            <form onSubmit={handleUpdateRecord} className="grid" style={{ gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Severity</label>
                  <select className="select" value={editRecord.severity} onChange={e => setEditRecord(prev => ({ ...prev, severity: e.target.value as any }))}>
                    {severities.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Status</label>
                  <select className="select" value={editRecord.status} onChange={e => setEditRecord(prev => ({ ...prev, status: e.target.value as any }))}>
                    {statuses.map(s => <option key={s} value={s}>{statusText(s)}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Expiry date</label>
                <input className="input" type="date" value={editRecord.expiryDate} onChange={e => setEditRecord(prev => ({ ...prev, expiryDate: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Description</label>
                <textarea className="input" rows={4} value={editRecord.description} onChange={e => setEditRecord(prev => ({ ...prev, description: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <button type="button" className="btn" style={{ background: '#dc2626' }} onClick={handleDeleteRecord} disabled={saving}>
                  Delete
                </button>
                <button type="submit" className="btn" disabled={saving} style={{ flex: 1 }}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>

            {Array.isArray(selectedRecord.documents) && selectedRecord.documents.length > 0 && (
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Documents</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {selectedRecord.documents.map((url: string, idx: number) => (
                    <a key={url + idx} href={getUploadUrl(url) || '#'} target="_blank" rel="noreferrer" className="muted">
                      📄 File {idx + 1}
                    </a>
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


