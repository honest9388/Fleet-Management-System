import React, { useEffect, useState } from 'react'
import { fetchMaintenance, fetchVehicles, createMaintenance, updateMaintenance, markMaintenanceCompleted, getUploadUrl } from '../api'
import { Modal } from './Modal'

export function Maintenance() {
  const [maintenance, setMaintenance] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    vehicleId: '',
    date: new Date().toISOString().split('T')[0],
    type: 'service' as 'service' | 'repair' | 'inspection' | 'license' | 'insurance',
    notes: '',
    costZmw: '',
    receipt: null as File | null,
    attachments: [] as File[],
    scheduled: false,
    scheduledFor: '' as string,
    projectCode: '',
    costCenter: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [maintenanceData, vehiclesData] = await Promise.all([fetchMaintenance(), fetchVehicles()])
      setMaintenance(maintenanceData)
      setVehicles(vehiclesData)
      setError('')
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await createMaintenance({
        vehicleId: parseInt(formData.vehicleId),
        date: formData.date,
        type: formData.type,
        notes: formData.notes || undefined,
        costZmw: formData.costZmw ? parseFloat(formData.costZmw) : undefined,
        receipt: formData.receipt || undefined,
        attachments: formData.attachments && formData.attachments.length ? formData.attachments : undefined,
        status: formData.scheduled ? 'scheduled' : 'completed',
        scheduledFor: formData.scheduled ? formData.scheduledFor || formData.date : undefined,
        projectCode: formData.projectCode || undefined,
        costCenter: formData.costCenter || undefined,
      })
      setIsModalOpen(false)
      setFormData({
        vehicleId: '',
        date: new Date().toISOString().split('T')[0],
        type: 'service',
        notes: '',
        costZmw: '',
        receipt: null,
        attachments: [],
        scheduled: false,
        scheduledFor: '',
        projectCode: '',
        costCenter: '',
      })
      loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  async function handleMarkCompleted(id: number) {
    try {
      await markMaintenanceCompleted(id)
      loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  function getVehicleName(vehicleId: number) {
    const vehicle = vehicles.find((v) => v.id === vehicleId)
    return vehicle ? `${vehicle.plateNumber} - ${vehicle.make} ${vehicle.model}` : `Vehicle #${vehicleId}`
  }

  function getTypeColor(type: string) {
    switch (type) {
      case 'license':
      case 'insurance':
        return { bg: '#dbeafe', color: '#1e40af' }
      case 'repair':
        return { bg: '#fee2e2', color: '#991b1b' }
      case 'service':
        return { bg: '#d1fae5', color: '#065f46' }
      case 'inspection':
        return { bg: '#fef3c7', color: '#92400e' }
      default:
        return { bg: '#f3f4f6', color: '#374151' }
    }
  }

  // Get vehicles with expiring licenses/insurance
  const vehiclesNeedingAttention = vehicles.filter((v) => {
    if (!v.licenseExpiry && !v.insuranceExpiry) return false
    const now = new Date()
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    const licenseExp = v.licenseExpiry ? new Date(v.licenseExpiry) : null
    const insuranceExp = v.insuranceExpiry ? new Date(v.insuranceExpiry) : null
    return (
      (licenseExp && licenseExp <= thirtyDaysFromNow) ||
      (insuranceExp && insuranceExp <= thirtyDaysFromNow)
    )
  })

  if (loading) {
    return (
      <div className="container">
        <h2>Maintenance</h2>
        <div className="card">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>Maintenance</h2>
        <button className="btn" onClick={() => setIsModalOpen(true)}>
          + Record Maintenance
        </button>
      </div>

      {error && <div style={{ color: '#b00020', marginBottom: 8, padding: '12px', background: '#fee', borderRadius: '8px' }}>{error}</div>}

      {/* Reminders Section */}
      {vehiclesNeedingAttention.length > 0 && (
        <div className="card" style={{ marginBottom: '24px', background: '#fef3c7', border: '1px solid #fbbf24' }}>
          <h3 style={{ marginTop: 0, color: '#92400e' }}>⚠️ Maintenance Reminders</h3>
          <div style={{ display: 'grid', gap: '8px' }}>
            {vehiclesNeedingAttention.map((v) => {
              const licenseExp = v.licenseExpiry ? new Date(v.licenseExpiry) : null
              const insuranceExp = v.insuranceExpiry ? new Date(v.insuranceExpiry) : null
              const now = new Date()
              const licenseDays = licenseExp ? Math.ceil((licenseExp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null
              const insuranceDays = insuranceExp ? Math.ceil((insuranceExp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null
              return (
                <div key={v.id} style={{ padding: '8px', background: 'white', borderRadius: '6px' }}>
                  <strong>{v.plateNumber}</strong>
                  {licenseDays !== null && (
                    <span style={{ marginLeft: '12px', color: licenseDays < 0 ? '#ef4444' : '#f59e0b' }}>
                      License: {licenseDays < 0 ? `Expired ${Math.abs(licenseDays)} days ago` : `Expires in ${licenseDays} days`}
                    </span>
                  )}
                  {insuranceDays !== null && (
                    <span style={{ marginLeft: '12px', color: insuranceDays < 0 ? '#ef4444' : '#f59e0b' }}>
                      Insurance: {insuranceDays < 0 ? `Expired ${Math.abs(insuranceDays)} days ago` : `Expires in ${insuranceDays} days`}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid">
        {maintenance.map((m) => {
          const typeStyle = getTypeColor(m.type)
          return (
            <div key={m.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                <div style={{ fontWeight: 700, fontSize: '16px' }}>{new Date(m.date).toLocaleDateString()}</div>
                <div
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: typeStyle.bg,
                    color: typeStyle.color,
                  }}
                >
                  {m.type.charAt(0).toUpperCase() + m.type.slice(1)}
                </div>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Vehicle:</strong> {getVehicleName(m.vehicleId)}
              </div>
              {m.projectCode && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Project:</strong> {m.projectCode}
                </div>
              )}
              {m.costCenter && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Cost center:</strong> {m.costCenter}
                </div>
              )}
              <div style={{ marginBottom: '8px' }}>
                <strong>Status:</strong> {m.status || 'completed'}
              </div>
              {m.scheduledFor && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Scheduled For:</strong> {new Date(m.scheduledFor).toLocaleDateString()}
                </div>
              )}
              {m.costZmw != null && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Cost:</strong> ZMW {parseFloat(m.costZmw).toLocaleString()}
                </div>
              )}
              {m.notes && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Notes:</strong> {m.notes}
                </div>
              )}
              {m.receiptUrl && (
                <div style={{ marginTop: '12px' }}>
                  <a
                    href={getUploadUrl(m.receiptUrl) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--wvz-orange)', textDecoration: 'none', fontWeight: 600 }}
                  >
                    📄 View Receipt
                  </a>
                </div>
              )}

              {m.attachments && Array.isArray(m.attachments) && m.attachments.length > 0 && (
                <div style={{ marginTop: '12px' }}>
                  <strong>Attachments:</strong>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                    {m.attachments.map((a: string, idx: number) => (
                      <a key={idx} href={getUploadUrl(a) || '#'} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--wvz-orange)', textDecoration: 'none' }}>
                        {a.split('/').pop()}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {m.status === 'scheduled' && (
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn" onClick={() => handleMarkCompleted(m.id)}>
                    Mark Completed
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {maintenance.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div className="muted">No maintenance records found. Record your first maintenance activity to get started.</div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Maintenance">
        <form onSubmit={handleSubmit}>
          {error && <div style={{ color: '#b00020', marginBottom: '12px', padding: '8px', background: '#fee', borderRadius: '6px' }}>{error}</div>}
          <div style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Vehicle *</label>
              <select
                className="select"
                value={formData.vehicleId}
                onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
                required
              >
                <option value="">Select a vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} - {v.make} {v.model}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Date *</label>
                <input
                  className="input"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Type *</label>
                <select
                  className="select"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  required
                >
                  <option value="service">Service</option>
                  <option value="repair">Repair</option>
                  <option value="inspection">Inspection</option>
                  <option value="license">License</option>
                  <option value="insurance">Insurance</option>
                </select>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Cost (ZMW)</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={formData.costZmw}
                onChange={(e) => setFormData({ ...formData, costZmw: e.target.value })}
                placeholder="0.00"
                min="0"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Notes</label>
              <textarea
                className="input"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Maintenance notes or description"
                rows={3}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Receipt</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setFormData({ ...formData, receipt: e.target.files?.[0] || null })}
                style={{ width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: '8px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Attachments (photos/videos, optional)</label>
              <input
                type="file"
                accept="image/*,video/*,.pdf"
                multiple
                onChange={(e) => setFormData({ ...formData, attachments: Array.from(e.target.files || []) })}
                style={{ width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: '8px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Project Code</label>
                <input className="input" value={formData.projectCode} onChange={(e) => setFormData({ ...formData, projectCode: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Cost Center</label>
                <input className="input" value={formData.costCenter} onChange={(e) => setFormData({ ...formData, costCenter: e.target.value })} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <label style={{ fontWeight: 600 }}>
                <input type="checkbox" checked={formData.scheduled} onChange={(e) => setFormData({ ...formData, scheduled: e.target.checked })} />{' '}
                Schedule for later
              </label>
              {formData.scheduled && (
                <input type="date" className="input" value={formData.scheduledFor || formData.date} onChange={(e) => setFormData({ ...formData, scheduledFor: e.target.value })} />
              )}
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button type="button" className="btn" style={{ background: '#6b7280' }} onClick={() => setIsModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Record Maintenance
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}

