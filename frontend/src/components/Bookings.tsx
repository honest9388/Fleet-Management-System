import React, { useEffect, useState } from 'react'
import { fetchBookings, fetchVehicles, createBooking, approveBooking } from '../api'
import { Modal } from './Modal'

export function Bookings() {
  const [bookings, setBookings] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [approvalModal, setApprovalModal] = useState<{ id: number; isOpen: boolean }>({ id: 0, isOpen: false })
  const [approvalNote, setApprovalNote] = useState('')
  const [formData, setFormData] = useState({
    vehicleId: '',
    startDate: '',
    endDate: '',
    purpose: '',
    projectCode: '',
    costCenter: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [bookingsData, vehiclesData] = await Promise.all([fetchBookings(), fetchVehicles()])
      setBookings(bookingsData)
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
      await createBooking({
        vehicleId: parseInt(formData.vehicleId),
        startDate: formData.startDate,
        endDate: formData.endDate,
        purpose: formData.purpose || undefined,
        projectCode: formData.projectCode || undefined,
        costCenter: formData.costCenter || undefined,
      })
      setIsModalOpen(false)
      setFormData({
        vehicleId: '',
        startDate: '',
        endDate: '',
        purpose: '',
        projectCode: '',
        costCenter: '',
      })
      loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  async function handleApproval(approve: boolean) {
    try {
      await approveBooking(approvalModal.id, approve, approvalNote)
      setApprovalModal({ id: 0, isOpen: false })
      setApprovalNote('')
      loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'approved':
        return { bg: '#d1fae5', color: '#065f46' }
      case 'rejected':
        return { bg: '#fee2e2', color: '#991b1b' }
      case 'pending':
        return { bg: '#fef3c7', color: '#92400e' }
      case 'completed':
        return { bg: '#dbeafe', color: '#1e40af' }
      default:
        return { bg: '#f3f4f6', color: '#374151' }
    }
  }

  function getVehicleName(vehicleId: number) {
    const vehicle = vehicles.find((v) => v.id === vehicleId)
    return vehicle ? `${vehicle.plateNumber} - ${vehicle.make} ${vehicle.model}` : `Vehicle #${vehicleId}`
  }

  if (loading) {
    return (
      <div className="container">
        <h2>Bookings</h2>
        <div className="card">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>Bookings</h2>
        <button className="btn" onClick={() => setIsModalOpen(true)}>
          + New Booking
        </button>
      </div>

      {error && <div style={{ color: '#b00020', marginBottom: 8, padding: '12px', background: '#fee', borderRadius: '8px' }}>{error}</div>}

      <div className="grid">
        {bookings.map((b) => {
          const statusStyle = getStatusColor(b.status)
          return (
            <div key={b.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                <div style={{ fontWeight: 700, fontSize: '16px' }}>{b.purpose || 'Vehicle Booking'}</div>
                <div
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: statusStyle.bg,
                    color: statusStyle.color,
                  }}
                >
                  {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                </div>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Vehicle:</strong> {getVehicleName(b.vehicleId)}
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>From:</strong> {new Date(b.startDate).toLocaleDateString()} {new Date(b.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>To:</strong> {new Date(b.endDate).toLocaleDateString()} {new Date(b.endDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              {b.projectCode && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Project:</strong> {b.projectCode}
                </div>
              )}
              {b.costCenter && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Cost Center:</strong> {b.costCenter}
                </div>
              )}
              {b.approvalNote && (
                <div style={{ marginTop: '12px', padding: '8px', background: '#f3f4f6', borderRadius: '6px', fontSize: '14px' }}>
                  <strong>Note:</strong> {b.approvalNote}
                </div>
              )}
              {b.status === 'pending' && (
                <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                  <button
                    className="btn"
                    style={{ flex: 1, background: '#10b981' }}
                    onClick={() => setApprovalModal({ id: b.id, isOpen: true })}
                  >
                    Review
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {bookings.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div className="muted">No bookings found. Create a new booking to get started.</div>
        </div>
      )}

      {/* Create Booking Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="New Booking">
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
                {vehicles
                  .filter((v) => v.isActive)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plateNumber} - {v.make} {v.model}
                    </option>
                  ))}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Start Date & Time *</label>
                <input
                  className="input"
                  type="datetime-local"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>End Date & Time *</label>
                <input
                  className="input"
                  type="datetime-local"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Purpose</label>
              <textarea
                className="input"
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                placeholder="Trip purpose or description"
                rows={3}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Project Code</label>
                <input
                  className="input"
                  value={formData.projectCode}
                  onChange={(e) => setFormData({ ...formData, projectCode: e.target.value })}
                  placeholder="Project code"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Cost Center</label>
                <input
                  className="input"
                  value={formData.costCenter}
                  onChange={(e) => setFormData({ ...formData, costCenter: e.target.value })}
                  placeholder="Cost center"
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button type="button" className="btn" style={{ background: '#6b7280' }} onClick={() => setIsModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Create Booking
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Approval Modal */}
      <Modal isOpen={approvalModal.isOpen} onClose={() => setApprovalModal({ id: 0, isOpen: false })} title="Review Booking">
        <div style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Approval Note</label>
            <textarea
              className="input"
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              placeholder="Optional note for approval or rejection"
              rows={3}
            />
          </div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button
              type="button"
              className="btn"
              style={{ background: '#ef4444' }}
              onClick={() => handleApproval(false)}
            >
              Reject
            </button>
            <button type="button" className="btn" style={{ background: '#10b981' }} onClick={() => handleApproval(true)}>
              Approve
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

