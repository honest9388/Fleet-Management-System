import React, { useEffect, useState } from 'react'
import { fetchCosts, fetchVehicles, createCost, deleteCost, getUploadUrl } from '../api'
import { Modal } from './Modal'

export function Costs() {
  const [items, setItems] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    vehicleId: '',
    date: new Date().toISOString().split('T')[0],
    category: 'fuel' as 'fuel' | 'maintenance' | 'toll' | 'parking' | 'other',
    amountZmw: '',
    notes: '',
    projectCode: '',
    costCenter: '',
    receipt: null as File | null,
  })

  useEffect(() => {
    load()
    fetchVehicles().then(setVehicles).catch(() => {})
  }, [])

  async function load() {
    setLoading(true)
    try {
      const data = await fetchCosts()
      setItems(Array.isArray(data) ? data : (data?.data ?? []))
      setError('')
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createCost({
        vehicleId: Number(form.vehicleId),
        date: form.date,
        category: form.category,
        amountZmw: Number(form.amountZmw),
        notes: form.notes || undefined,
        projectCode: form.projectCode || undefined,
        costCenter: form.costCenter || undefined,
        receipt: form.receipt || undefined,
      } as any)
      setIsModalOpen(false)
      setForm({ vehicleId: '', date: new Date().toISOString().split('T')[0], category: 'fuel', amountZmw: '', notes: '', projectCode: '', costCenter: '', receipt: null })
      load()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this cost record?')) return
    try {
      await deleteCost(id)
      load()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  function getVehicleName(vehicleId: number) {
    const v = vehicles.find((x) => x.id === vehicleId)
    return v ? `${v.plateNumber} - ${v.make} ${v.model}` : `Vehicle #${vehicleId}`
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>Costs</h2>
        <button className="btn" onClick={() => setIsModalOpen(true)}>+ Record Cost</button>
      </div>

      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}

      {loading ? (
        <div className="card">Loading...</div>
      ) : (
        <div className="grid">
          {items.map((c) => (
            <div key={c.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700 }}>{(c.category || '').toUpperCase()}</div>
                <div className="muted">{new Date(c.date).toLocaleDateString()}</div>
              </div>
              <div style={{ marginTop: 8 }}><strong>Vehicle:</strong> {getVehicleName(c.vehicleId)}</div>
              <div style={{ marginTop: 6 }}><strong>Amount:</strong> ZMW {Number(c.amountZmw).toLocaleString()}</div>
              {c.projectCode && <div style={{ marginTop: 6 }}><strong>Project:</strong> {c.projectCode}</div>}
              {c.costCenter && <div style={{ marginTop: 6 }}><strong>Cost center:</strong> {c.costCenter}</div>}
              {c.notes && <div style={{ marginTop: 6 }}><strong>Notes:</strong> {c.notes}</div>}
              {c.receiptUrl && (
                <div style={{ marginTop: 8 }}>
                  <a href={getUploadUrl(c.receiptUrl) || '#'} target="_blank" rel="noopener noreferrer">📄 View receipt</a>
                </div>
              )}
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="btn" onClick={() => handleDelete(c.id)} style={{ background: '#ef4444' }}>Delete</button>
              </div>
            </div>
          ))}
          {items.length === 0 && <div className="card"><div className="muted">No cost records found.</div></div>}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Cost">
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gap: 12 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Vehicle *</label>
              <select className="select" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })} required>
                <option value="">Select vehicle</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} - {v.make} {v.model}</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Date *</label>
                <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Category *</label>
                <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })} required>
                  <option value="fuel">Fuel</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="toll">Toll</option>
                  <option value="parking">Parking</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Amount (ZMW) *</label>
              <input className="input" type="number" step="0.01" value={form.amountZmw} onChange={(e) => setForm({ ...form, amountZmw: e.target.value })} required />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Project Code</label>
              <input className="input" value={form.projectCode} onChange={(e) => setForm({ ...form, projectCode: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Cost Center</label>
              <input className="input" value={form.costCenter} onChange={(e) => setForm({ ...form, costCenter: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Notes</label>
              <textarea className="input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Receipt (optional)</label>
              <input type="file" accept="image/*,.pdf" onChange={(e) => setForm({ ...form, receipt: e.target.files?.[0] || null })} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" style={{ background: '#6b7280' }} onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving...' : 'Record Cost'}</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
