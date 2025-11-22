import React, { useEffect, useState } from 'react'
import { fetchTrips, fetchVehicles, fetchBookings, createTrip, getUploadUrl, startTrip, finishTrip, getStoredUser } from '../api'
import { Modal } from './Modal'

export function Trips() {
  const [trips, setTrips] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [bookings, setBookings] = useState<any[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    vehicleId: '',
    date: new Date().toISOString().split('T')[0],
    startOdometerKm: '',
    endOdometerKm: '',
    startLocation: '',
    endLocation: '',
    route: '',
    purpose: '',
    projectCode: '',
    costCenter: '',
    fuelLiters: '',
    fuelReceipt: null as File | null,
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    try {
      const u = getStoredUser()
      setCurrentUser(u)
    } catch (_) {
      setCurrentUser(null)
    }
  }, [])
      const [selectedBooking, setSelectedBooking] = useState<string>('');
      const [showAllBookings, setShowAllBookings] = useState<boolean>(false)

  async function loadData() {
    try {
      setLoading(true)
      const [tripsData, vehiclesData, bookingsData] = await Promise.all([fetchTrips(), fetchVehicles(), fetchBookings()])
      setTrips(tripsData)
      setVehicles(vehiclesData)
      setBookings(bookingsData)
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
      // If a booking is selected, ensure it is approved
      const selectedBookingId = selectedBooking ? parseInt(selectedBooking) : null
      if (selectedBookingId) {
        const booking = bookings.find((b) => b.id === selectedBookingId)
        if (!booking) {
          setError('Selected booking not found')
          return
        }
        if (booking.status !== 'approved') {
          setError('Selected booking must be approved before logging a trip')
          return
        }
      }

      // Client-side validation
      const s = parseInt(formData.startOdometerKm || '0')
      const en = parseInt(formData.endOdometerKm || '0')
      if (isNaN(s) || isNaN(en)) {
        setError('Start and end odometer must be valid numbers')
        return
      }
      if (en < s) {
        setError('End odometer must be greater than or equal to start odometer')
        return
      }

      await createTrip({
        vehicleId: parseInt(formData.vehicleId),
        bookingId: selectedBookingId || undefined,
        date: formData.date,
        startLocation: formData.startLocation || undefined,
        endLocation: formData.endLocation || undefined,
        startOdometerKm: s,
        endOdometerKm: en,
        route: formData.route || undefined,
        purpose: formData.purpose || undefined,
        projectCode: formData.projectCode || undefined,
        costCenter: formData.costCenter || undefined,
        fuelLiters: formData.fuelLiters ? parseFloat(formData.fuelLiters) : undefined,
        fuelReceipt: formData.fuelReceipt || undefined,
      })
      setIsModalOpen(false)
      setFormData({
        vehicleId: '',
        date: new Date().toISOString().split('T')[0],
        startOdometerKm: '',
        endOdometerKm: '',
        startLocation: '',
        endLocation: '',
        route: '',
        purpose: '',
        projectCode: '',
        costCenter: '',
        fuelLiters: '',
        fuelReceipt: null,
      })
      loadData()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  function getVehicleName(vehicleId: number) {
    const vehicle = vehicles.find((v) => v.id === vehicleId)
    return vehicle ? `${vehicle.plateNumber} - ${vehicle.make} ${vehicle.model}` : `Vehicle #${vehicleId}`
  }

  function calculateDistance(start: number, end: number) {
    return end - start
  }

  if (loading) {
    return (
      <div className="container">
        <h2>Trips</h2>
        <div className="card">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>Trips</h2>
        <button className="btn" onClick={() => setIsModalOpen(true)}>
          + Log Trip
        </button>
      </div>

      {error && <div style={{ color: '#b00020', marginBottom: 8, padding: '12px', background: '#fee', borderRadius: '8px' }}>{error}</div>}

      <div className="grid">
        {trips.map((t) => {
          const distance = t.distanceKm != null ? t.distanceKm : (t.startOdometerKm != null && t.endOdometerKm != null ? calculateDistance(t.startOdometerKm, t.endOdometerKm) : 0)
          return (
            <div key={t.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ fontWeight: 700, fontSize: '16px' }}>{new Date(t.date).toLocaleDateString()}</div>
                <div style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, background: t.status === 'in-progress' ? '#fef3c7' : t.status === 'completed' ? '#dbeafe' : '#f3f4f6' }}>
                  {t.status?.charAt(0)?.toUpperCase() + t.status?.slice(1)}
                </div>
              </div>
              
              <div style={{ marginBottom: '8px' }}>
                <strong>Vehicle:</strong> {getVehicleName(t.vehicleId)}
              </div>
              {t.route && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Route:</strong> {t.route}
                </div>
              )}
              {(t.startLocation || t.endLocation) && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>From:</strong> {t.startLocation || '—'} <strong style={{ marginLeft: 12 }}>To:</strong> {t.endLocation || '—'}
                </div>
              )}
              {t.purpose && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Purpose:</strong> {t.purpose}
                </div>
              )}
              <div style={{ marginBottom: '8px' }}>
                <strong>Distance:</strong> {distance.toLocaleString()} km
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Odometer:</strong> {t.startOdometerKm.toLocaleString()} → {t.endOdometerKm.toLocaleString()} km
              </div>
              {t.fuelLiters != null && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Fuel:</strong> {parseFloat(t.fuelLiters).toFixed(2)} L
                  {distance > 0 && (
                    <span className="muted"> ({((parseFloat(t.fuelLiters) / distance) * 100).toFixed(2)} L/100km)</span>
                  )}
                </div>
              )}
              {t.projectCode && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Project:</strong> {t.projectCode}
                </div>
              )}
              {t.costCenter && (
                <div style={{ marginBottom: '8px' }}>
                  <strong>Cost Center:</strong> {t.costCenter}
                </div>
              )}
              {t.fuelReceiptUrl && (
                <div style={{ marginTop: '12px' }}>
                  <a
                    href={getUploadUrl(t.fuelReceiptUrl) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--wvz-orange)', textDecoration: 'none', fontWeight: 600 }}
                  >
                    📄 View Receipt
                  </a>
                </div>
              )}
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                {(currentUser?.role === 'driver' || currentUser?.role === 'admin') && (
                  <>
                    {t.status !== 'in-progress' && t.status !== 'completed' && (
                      <button className="btn" style={{ background: '#f59e0b' }} onClick={async () => {
                        try {
                          setError('')
                          await startTrip(t.id, { startOdometerKm: t.startOdometerKm })
                          loadData()
                        } catch (e: any) {
                          setError(e?.response?.data?.error || e.message)
                        }
                      }}>Start</button>
                    )}

                    {t.status === 'in-progress' && (
                      <button className="btn" style={{ background: '#10b981' }} onClick={async () => {
                        try {
                          setError('')
                          await finishTrip(t.id, { endOdometerKm: t.endOdometerKm })
                          loadData()
                        } catch (e: any) {
                          setError(e?.response?.data?.error || e.message)
                        }
                      }}>Finish</button>
                    )}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {trips.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div className="muted">No trips logged. Log your first trip to get started.</div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Log Trip">
        <form onSubmit={handleSubmit}>
          {error && <div style={{ color: '#b00020', marginBottom: '12px', padding: '8px', background: '#fee', borderRadius: '6px' }}>{error}</div>}
          <div style={{ display: 'grid', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Booking (optional)</label>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <select
                      className="select"
                      value={selectedBooking}
                      onChange={(e) => setSelectedBooking(e.target.value)}
                    >
                      <option value="">No booking</option>
                      {bookings
                        .filter((b) => (!formData.vehicleId || b.vehicleId === parseInt(formData.vehicleId)) && b.status === 'approved')
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {`#${b.id} — ${b.projectCode || b.purpose || 'Booking'} (${b.status}) ${new Date(b.startDate).toLocaleDateString()} → ${new Date(b.endDate).toLocaleDateString()}`}
                          </option>
                        ))}
                      {!showAllBookings && bookings.some(b => (!formData.vehicleId || b.vehicleId === parseInt(formData.vehicleId)) && b.status !== 'approved') && (
                        <option value="__more__">-- Show more bookings (incl. pending) --</option>
                      )}
                      {showAllBookings && bookings
                        .filter((b) => !formData.vehicleId || b.vehicleId === parseInt(formData.vehicleId))
                        .map((b) => (
                          <option key={b.id} value={b.id} disabled={b.status !== 'approved'}>
                            {`#${b.id} — ${b.projectCode || b.purpose || 'Booking'} (${b.status}) ${new Date(b.startDate).toLocaleDateString()} → ${new Date(b.endDate).toLocaleDateString()}`}
                          </option>
                        ))}
                    </select>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input id="showAllBookings" type="checkbox" checked={showAllBookings} onChange={(e) => setShowAllBookings(e.target.checked)} />
                      <label htmlFor="showAllBookings" className="muted" style={{ fontSize: 13 }}>Show all bookings (including pending/rejected)</label>
                    </div>
                    <div className="muted" style={{ fontSize: 13 }}>Only approved bookings are valid for trip logging. Select "Show all bookings" to view others (they are disabled).</div>
                  </div>
                </div>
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
                      {v.plateNumber} - {v.make} {v.model} (Current: {v.odometerKm?.toLocaleString() || 0} km)
                    </option>
                  ))}
              </select>
            </div>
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
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Start Odometer (km) *</label>
                <input
                  className="input"
                  type="number"
                  value={formData.startOdometerKm}
                  onChange={(e) => setFormData({ ...formData, startOdometerKm: e.target.value })}
                  required
                  min="0"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>End Odometer (km) *</label>
                <input
                  className="input"
                  type="number"
                  value={formData.endOdometerKm}
                  onChange={(e) => setFormData({ ...formData, endOdometerKm: e.target.value })}
                  required
                  min="0"
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Route</label>
              <input
                className="input"
                value={formData.route}
                onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                placeholder="Start → Destination"
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Start Location</label>
                <input
                  className="input"
                  value={(formData as any).startLocation}
                  onChange={(e) => setFormData({ ...formData, startLocation: e.target.value })}
                  placeholder="e.g. Lusaka Office"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>End Location</label>
                <input
                  className="input"
                  value={(formData as any).endLocation}
                  onChange={(e) => setFormData({ ...formData, endLocation: e.target.value })}
                  placeholder="e.g. Mwinilunga Clinic"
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
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Fuel (Liters)</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={formData.fuelLiters}
                onChange={(e) => setFormData({ ...formData, fuelLiters: e.target.value })}
                placeholder="0.00"
                min="0"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Fuel Receipt</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setFormData({ ...formData, fuelReceipt: e.target.files?.[0] || null })}
                style={{ width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: '8px' }}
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
                Log Trip
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}

