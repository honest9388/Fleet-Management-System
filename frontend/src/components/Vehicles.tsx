import React, { useEffect, useState } from 'react'
import { fetchVehicles, createVehicle } from '../api'
import { Modal } from './Modal'

export function Vehicles() {
  const [vehicles, setVehicles] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    plateNumber: '',
    make: '',
    model: '',
    year: '',
    fuelType: 'petrol' as 'petrol' | 'diesel' | 'hybrid' | 'electric',
    licenseExpiry: '',
    insuranceExpiry: '',
  })

  useEffect(() => {
    loadVehicles()
  }, [])

  async function loadVehicles() {
    try {
      setLoading(true)
      const data = await fetchVehicles()
      setVehicles(data)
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
      await createVehicle({
        plateNumber: formData.plateNumber,
        make: formData.make,
        model: formData.model,
        year: formData.year ? parseInt(formData.year) : undefined,
        fuelType: formData.fuelType,
        licenseExpiry: formData.licenseExpiry || undefined,
        insuranceExpiry: formData.insuranceExpiry || undefined,
      })
      setIsModalOpen(false)
      setFormData({
        plateNumber: '',
        make: '',
        model: '',
        year: '',
        fuelType: 'petrol',
        licenseExpiry: '',
        insuranceExpiry: '',
      })
      loadVehicles()
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    }
  }

  function getExpiryStatus(expiryDate: string | null) {
    if (!expiryDate) return { status: 'unknown', color: '#6b7280', text: 'Not set' }
    const expiry = new Date(expiryDate)
    const now = new Date()
    const daysUntilExpiry = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    if (daysUntilExpiry < 0) return { status: 'expired', color: '#ef4444', text: 'Expired' }
    if (daysUntilExpiry <= 30) return { status: 'warning', color: '#f59e0b', text: `${daysUntilExpiry} days` }
    return { status: 'ok', color: '#10b981', text: `${daysUntilExpiry} days` }
  }

  if (loading) {
    return (
      <div className="container">
        <h2>Vehicles</h2>
        <div className="card">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>Vehicles</h2>
        <button className="btn" onClick={() => setIsModalOpen(true)}>
          + Add Vehicle
        </button>
      </div>

      {error && <div style={{ color: '#b00020', marginBottom: 8, padding: '12px', background: '#fee', borderRadius: '8px' }}>{error}</div>}

      <div className="grid">
        {vehicles.map((v) => {
          const licenseStatus = getExpiryStatus(v.licenseExpiry)
          const insuranceStatus = getExpiryStatus(v.insuranceExpiry)
          return (
            <div key={v.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                <div style={{ fontWeight: 700, fontSize: '18px' }}>{v.plateNumber}</div>
                <div
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: v.isActive ? '#d1fae5' : '#fee2e2',
                    color: v.isActive ? '#065f46' : '#991b1b',
                  }}
                >
                  {v.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>{v.make} {v.model}</strong>
                {v.year && <span> ({v.year})</span>}
              </div>
              <div className="muted" style={{ marginBottom: '8px' }}>
                Odometer: {v.odometerKm?.toLocaleString() || 0} km
              </div>
              {v.fuelType && (
                <div className="muted" style={{ marginBottom: '8px' }}>
                  Fuel: {v.fuelType.charAt(0).toUpperCase() + v.fuelType.slice(1)}
                </div>
              )}
              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span className="muted">License:</span>
                  <span style={{ color: licenseStatus.color, fontWeight: 600 }}>{licenseStatus.text}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="muted">Insurance:</span>
                  <span style={{ color: insuranceStatus.color, fontWeight: 600 }}>{insuranceStatus.text}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {vehicles.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div className="muted">No vehicles found. Add your first vehicle to get started.</div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Vehicle">
        <form onSubmit={handleSubmit}>
          {error && <div style={{ color: '#b00020', marginBottom: '12px', padding: '8px', background: '#fee', borderRadius: '6px' }}>{error}</div>}
          <div style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Plate Number *</label>
              <input
                className="input"
                value={formData.plateNumber}
                onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })}
                required
                placeholder="ABC 1234"
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Make *</label>
                <input
                  className="input"
                  value={formData.make}
                  onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                  required
                  placeholder="Toyota"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Model *</label>
                <input
                  className="input"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  required
                  placeholder="Hiace"
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Year</label>
                <input
                  className="input"
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                  placeholder="2020"
                  min="1900"
                  max="2100"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Fuel Type</label>
                <select
                  className="select"
                  value={formData.fuelType}
                  onChange={(e) => setFormData({ ...formData, fuelType: e.target.value as any })}
                >
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="electric">Electric</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>License Expiry</label>
                <input
                  className="input"
                  type="date"
                  value={formData.licenseExpiry}
                  onChange={(e) => setFormData({ ...formData, licenseExpiry: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Insurance Expiry</label>
                <input
                  className="input"
                  type="date"
                  value={formData.insuranceExpiry}
                  onChange={(e) => setFormData({ ...formData, insuranceExpiry: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button type="button" className="btn" style={{ background: '#6b7280' }} onClick={() => setIsModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Add Vehicle
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}

