import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom'
import './theme.css'
import {
  login,
  fetchVehicles,
  createVehicle,
  fetchBookings,
  createBooking,
  approveBooking,
  updateBookingStatus,
  fetchTrips,
  fetchMaintenance,
  fetchCosts,
  fetchRemindersAll,
  fetchDashboardStats,
  fetchRecentActivity,
  fetchVehicleUtilization,
  fetchCostReport,
  fetchComplianceReport,
  startTrip,
  finishTrip,
  logout,
  getStoredUser,
  AUTH_EVENT,
} from './api'
import { Trips as TripsPage } from './components/Trips'
import { Maintenance as MaintenancePage } from './components/Maintenance'
import { Costs as CostsPage } from './components/Costs'
import { Inspections as InspectionsPage } from './components/Inspections'
import { Compliance as CompliancePage } from './components/Compliance'
import { Reports as ReportsPage } from './components/Reports'
import Telematics from './components/Telematics'

function useAuthToken() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('auth_token'))
  useEffect(() => {
    const update = () => setToken(localStorage.getItem('auth_token'))
    const onStorage = () => update()
    window.addEventListener('storage', onStorage)
    window.addEventListener(AUTH_EVENT, onStorage as EventListener)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(AUTH_EVENT, onStorage as EventListener)
    }
  }, [])
  return token
}

function useAuthUser() {
  const [user, setUser] = useState<any>(() => getStoredUser())
  useEffect(() => {
    const update = () => setUser(getStoredUser())
    window.addEventListener('storage', update)
    window.addEventListener(AUTH_EVENT, update as EventListener)
    return () => {
      window.removeEventListener('storage', update)
      window.removeEventListener(AUTH_EVENT, update as EventListener)
    }
  }, [])
  return user
}

function Navbar() {
  const token = useAuthToken()
  const user = useAuthUser()
  const [menuOpen, setMenuOpen] = useState(false)
  if (!token) return null
  return (
    <div className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img
          src={new URL('./assets/WVZ LOGO.png', import.meta.url).href}
          alt="WVZ logo"
          style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 6, background: 'var(--wvz-white)', padding: 4 }}
          onError={(e: any) => { e.currentTarget.style.display = 'none' }}
        />
        <div style={{ fontWeight: 800 }}>Smart Fleet</div>
      </div>
      <div className="nav-links">
        <NavLink className="nav-link" to="/">Dashboard</NavLink>
        <NavLink className="nav-link" to="/vehicles">Vehicles</NavLink>
        <NavLink className="nav-link" to="/bookings">Bookings</NavLink>
        <NavLink className="nav-link" to="/trips">Trips</NavLink>
        <NavLink className="nav-link" to="/maintenance">Maintenance</NavLink>
        {/* Inspections and Compliance moved into Menu dropdown */}
        <NavLink className="nav-link" to="/reminders">Reminders</NavLink>
        <NavLink className="nav-link" to="/costs">Costs</NavLink>
        <NavLink className="nav-link" to="/telematics">Telematics</NavLink>
        <NavLink className="nav-link" to="/reports">Reports</NavLink>
      </div>
      <div style={{ position: 'relative' }}>
        <button className="btn" style={{ padding: '8px 12px' }} onClick={() => setMenuOpen(v => !v)}>
          Menu
        </button>
        {menuOpen && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              marginTop: 8,
              background: '#fff',
              borderRadius: 10,
              boxShadow: '0 12px 26px rgba(15, 23, 42, 0.12)',
              padding: 12,
              minWidth: 220,
              zIndex: 20,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <NavLink
                to="/inspections"
                className="nav-link"
                style={{ color: '#0f172a', background: 'transparent', padding: 8, borderRadius: 8 }}
                onClick={() => setMenuOpen(false)}
              >
                Inspections
              </NavLink>
              <NavLink
                to="/compliance"
                className="nav-link"
                style={{ color: '#0f172a', background: 'transparent', padding: 8, borderRadius: 8 }}
                onClick={() => setMenuOpen(false)}
              >
                Compliance
              </NavLink>
              <div style={{ height: 1, background: '#eef2ff', margin: '6px 0' }} />
              <div className="muted" style={{ marginBottom: 4, fontSize: 13 }}>
                {user ? `Signed in as ${user.name || user.email}` : 'Signed in'}
              </div>
              <button
                className="btn"
                style={{ width: '100%', background: '#ef4444', boxShadow: '0 12px 22px rgba(239, 68, 68, 0.28)' }}
                onClick={() => {
                  setMenuOpen(false)
                  logout()
                }}
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function PageShell({ title, children }: { title: string, children?: React.ReactNode }) {
  return (
    <div className="container">
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <div className="card">{children}</div>
    </div>
  )
}

function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [utilization, setUtilization] = useState<any[]>([])
  const [costBreakdown, setCostBreakdown] = useState<any[]>([])
  const [complianceSummary, setComplianceSummary] = useState<any>(null)
  const costColors = ['#2563eb', '#f97316', '#10b981', '#8b5cf6', '#ec4899']
  const compliancePill = (tone: string, label: string, value: number) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e2e8f0' }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <span style={{ color: tone }}>{value}</span>
    </div>
  )

  useEffect(() => {
    setLoading(true)
    const today = new Date().toISOString().split('T')[0]
    const firstOfMonth = new Date()
    firstOfMonth.setDate(1)
    const firstDay = firstOfMonth.toISOString().split('T')[0]

    Promise.all([
      fetchDashboardStats(),
      fetchVehicleUtilization(),
      fetchCostReport({ startDate: firstDay, endDate: today }).catch(() => null),
      fetchComplianceReport({}).catch(() => null),
    ])
      .then(([statsData, utilData, costData, complianceData]) => {
        setStats(statsData)
        setError('')
        // sort by distance desc and pick top 5
        const sorted = (utilData || []).slice().sort((a: any, b: any) => (b.totalDistance || 0) - (a.totalDistance || 0)).slice(0, 5)
        setUtilization(sorted)
        // Cost breakdown by project/cost center (top 5)
        if (costData?.summary) {
          const sorted = costData.summary
            .sort((a: any, b: any) => (b.totalAmount || 0) - (a.totalAmount || 0))
            .slice(0, 5)
          setCostBreakdown(sorted)
        }
        // Compliance summary
        if (complianceData) {
          setComplianceSummary(complianceData)
        }
      })
      .catch((e: any) => setError(e?.response?.data?.error || e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <PageShell title="Dashboard">
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      {loading && <div className="muted">Loading dashboard...</div>}
      {!loading && stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <div className="card">
            <div style={{ fontSize: 12 }} className="muted">Total vehicles</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>{stats.vehicles.total}</div>
            <div className="muted">Active: {stats.vehicles.active} • Inactive: {stats.vehicles.inactive}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: 12 }} className="muted">Trips this period</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>{stats.trips.total}</div>
            <div className="muted">Distance: {stats.trips.totalDistance} km • Fuel: {stats.trips.totalFuel} L</div>
          </div>
          <div className="card">
            <div style={{ fontSize: 12 }} className="muted">Costs (ZMW)</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>{Number(stats.costs.total || 0).toLocaleString()}</div>
            <div className="muted">Fuel: {Number(stats.costs.fuel || 0).toLocaleString()} • Maint: {Number(stats.costs.maintenance || 0).toLocaleString()}</div>
          </div>
          <div className="card" style={{ gridColumn: 'span 3' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 700 }}>Recent activity</div>
              <button className="btn" style={{ padding: '6px 12px', fontSize: 13 }} onClick={() => navigate('/reports')}>
                View Reports →
              </button>
            </div>
            <RecentActivity limit={6} />
          </div>
          <div className="card" style={{ gridColumn: 'span 3' }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Top vehicles by distance</div>
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={utilization || []} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <XAxis dataKey="plateNumber" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="totalDistance" fill="#2563eb" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 700 }}>Cost breakdown (ZMW)</div>
              <button className="btn" style={{ padding: '6px 12px', fontSize: 13 }} onClick={() => navigate('/reports')}>
                Details →
              </button>
            </div>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Fuel', value: stats.costs.fuel || 0 },
                      { name: 'Maintenance', value: stats.costs.maintenance || 0 },
                      { name: 'Other', value: stats.costs.other || 0 },
                    ]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    label
                  >
                    {[0, 1, 2].map(index => (
                      <Cell key={`cell-${index}`} fill={costColors[index % costColors.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {costBreakdown.length > 0 && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: '#475569' }}>Top spending by project/cost center</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {costBreakdown.slice(0, 3).map((item: any, idx: number) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span className="muted">
                        {item.projectCode || '—'} / {item.costCenter || '—'}
                      </span>
                      <span style={{ fontWeight: 600 }}>ZMW {Number(item.totalAmount || 0).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 700 }}>Compliance status</div>
              <button className="btn" style={{ padding: '6px 12px', fontSize: 13 }} onClick={() => navigate('/compliance')}>
                View →
              </button>
            </div>
            <div style={{ marginBottom: 12, fontSize: 13 }} className="muted">
              Active issues and critical alerts to monitor.
            </div>
            {compliancePill('#dc2626', 'Critical', stats.compliance.critical || 0)}
            {compliancePill('#f59e0b', 'Active', stats.compliance.active || 0)}
            {complianceSummary && (
              <>
                {compliancePill('#10b981', 'Resolved', complianceSummary.compliance?.filter((c: any) => c.status === 'resolved').length || 0)}
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #e2e8f0' }}>
                  <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>By type</div>
                  {complianceSummary.summary?.slice(0, 3).map((s: any, idx: number) => (
                    <div key={idx} style={{ fontSize: 11, display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span className="muted">{s.type?.replace('_', ' ')}</span>
                      <span style={{ fontWeight: 600 }}>{s.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
              <div className="muted" style={{ fontSize: 12 }}>Inspection pass rate</div>
              <div style={{ fontWeight: 700, fontSize: 20 }}>{stats.inspections.passRate || 0}%</div>
              <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                {stats.inspections.total || 0} total • {stats.inspections.failed || 0} failed
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
function RecentActivity({ limit = 6 }: { limit?: number }) {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    fetchRecentActivity(limit)
      .then(data => setItems(data || []))
      .catch(err => console.error('Failed to load recent activity', err))
      .finally(() => setLoading(false))
  }, [limit])

  if (loading) return <div className="muted">Loading activity...</div>
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {items.map(i => (
        <div key={`${i.type}-${i.id}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 600 }}>{i.type}</div>
            <div className="muted" style={{ fontSize: 12 }}>{i.vehicle ? `Vehicle: ${i.vehicle}` : ''}</div>
          </div>
          <div className="muted" style={{ fontSize: 12 }}>{new Date(i.date).toLocaleString()}</div>
        </div>
      ))}
      {items.length === 0 && <div className="muted">No recent activity</div>}
    </div>
  )
}
const fuelOptions = ['petrol', 'diesel', 'hybrid', 'electric'] as const

function formatDate(date?: string) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString()
}

function expiryStatus(date?: string) {
  if (!date) return null
  const diff = (new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  if (diff < 0) return { label: 'Expired', tone: '#dc2626' }
  if (diff <= 30) return { label: 'Expiring soon', tone: '#ea580c' }
  return null
}

function getErrorMessage(error: any, fallback: string) {
  const status = error?.response?.status
  if (status === 401) {
    return 'Your session has expired. Please log in again.'
  }
  if (status === 403) {
    return 'You do not have permission to perform this action.'
  }
  return error?.response?.data?.error || fallback
}

function Vehicles() {
  const [items, setItems] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [form, setForm] = useState({
    plateNumber: '',
    make: '',
    model: '',
    year: '',
    fuelType: '',
    licenseExpiry: '',
    insuranceExpiry: '',
    odometerKm: '',
  })

  const resetForm = () => {
    setForm({
      plateNumber: '',
      make: '',
      model: '',
      year: '',
      fuelType: '',
      licenseExpiry: '',
      insuranceExpiry: '',
      odometerKm: '',
    })
    setSaving(false)
  }

  const loadVehicles = () => {
    setLoading(true)
    fetchVehicles()
      .then(data => {
        setItems(data)
        setError('')
      })
      .catch(e => {
        setError(getErrorMessage(e, e.message))
        if (e?.response?.status === 401) {
          setTimeout(() => logout(), 1200)
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadVehicles()
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSuccessMsg('')
    setError('')
    try {
      await createVehicle({
        plateNumber: form.plateNumber,
        make: form.make,
        model: form.model,
        year: form.year ? Number(form.year) : undefined,
        fuelType: form.fuelType ? (form.fuelType as typeof fuelOptions[number]) : undefined,
        licenseExpiry: form.licenseExpiry || undefined,
        insuranceExpiry: form.insuranceExpiry || undefined,
        odometerKm: form.odometerKm ? Number(form.odometerKm) : undefined,
      })
      setSuccessMsg('Vehicle added successfully')
      resetForm()
      setShowForm(false)
      loadVehicles()
    } catch (e: any) {
      setError(getErrorMessage(e, e.message))
      if (e?.response?.status === 401) {
        setTimeout(() => logout(), 1200)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell title="Vehicles">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <div style={{ fontWeight: 600 }}>Fleet overview</div>
          <div className="muted" style={{ fontSize: 13 }}>Track licensing, insurance, and usage.</div>
        </div>
        <button
          className="btn"
          onClick={() => {
            setSuccessMsg('')
            setError('')
            setShowForm(true)
          }}
        >
          Add vehicle
        </button>
      </div>
      {successMsg && (
        <div style={{ background: '#ecfdf3', color: '#166534', padding: 10, borderRadius: 8, marginBottom: 12 }}>
          {successMsg}
        </div>
      )}
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      {loading ? (
        <div className="muted">Loading vehicles...</div>
      ) : (
        <div className="grid">
          {items.map(v => {
            const licenseStatus = expiryStatus(v.licenseExpiry)
            const insuranceStatus = expiryStatus(v.insuranceExpiry)
            return (
              <div key={v.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 18 }}>{v.plateNumber}</div>
                    <div className="muted">{v.make} {v.model} {v.year ? `• ${v.year}` : ''}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {licenseStatus && (
                      <span style={{ background: licenseStatus.tone, color: '#fff', padding: '4px 8px', borderRadius: 20, fontSize: 12 }}>
                        Licence {licenseStatus.label}
                      </span>
                    )}
                    {insuranceStatus && (
                      <span style={{ background: insuranceStatus.tone, color: '#fff', padding: '4px 8px', borderRadius: 20, fontSize: 12 }}>
                        Insurance {insuranceStatus.label}
                      </span>
                    )}
                  </div>
                </div>
                <div className="muted" style={{ fontSize: 13 }}>Fuel: {v.fuelType || 'N/A'} • Odo: {v.odometerKm ?? 0} km</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, fontSize: 13 }}>
                  <div>
                    <div className="muted">License expiry</div>
                    <div>{formatDate(v.licenseExpiry)}</div>
                  </div>
                  <div>
                    <div className="muted">Insurance expiry</div>
                    <div>{formatDate(v.insuranceExpiry)}</div>
                  </div>
                </div>
              </div>
            )
          })}
          {items.length === 0 && (
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 6 }}>No vehicles yet</div>
              <div className="muted" style={{ marginBottom: 0 }}>
                Add your first vehicle to track licensing, inspections, and mileage.
              </div>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.32)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 30,
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 520, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 20 }}>Add vehicle</div>
                <div className="muted" style={{ fontSize: 13 }}>Capture vehicle profile for WVZ fleet.</div>
              </div>
              <button
                className="btn"
                style={{ background: '#6b7280', boxShadow: 'none' }}
                type="button"
                onClick={() => {
                  resetForm()
                  setShowForm(false)
                }}
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <input className="input" name="plateNumber" placeholder="Plate number *" value={form.plateNumber} onChange={handleChange} required />
              <input className="input" name="make" placeholder="Make *" value={form.make} onChange={handleChange} required />
              <input className="input" name="model" placeholder="Model *" value={form.model} onChange={handleChange} required />
              <input className="input" name="year" placeholder="Year" value={form.year} onChange={handleChange} />
              <select className="select" name="fuelType" value={form.fuelType} onChange={handleChange}>
                <option value="">Fuel type</option>
                {fuelOptions.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <input className="input" name="odometerKm" placeholder="Odometer (km)" value={form.odometerKm} onChange={handleChange} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="muted" style={{ fontSize: 12 }}>License expiry</span>
                <input className="input" type="date" name="licenseExpiry" value={form.licenseExpiry} onChange={handleChange} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="muted" style={{ fontSize: 12 }}>Insurance expiry</span>
                <input className="input" type="date" name="insuranceExpiry" value={form.insuranceExpiry} onChange={handleChange} />
              </div>
              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                <button type="button" className="btn" style={{ background: '#9ca3af', boxShadow: 'none' }} onClick={() => { resetForm(); setShowForm(false) }}>
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={saving} style={{ opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Saving...' : 'Save vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  )
}
function statusTone(status: string) {
  switch (status) {
    case 'approved': return { bg: '#ecfdf3', pill: '#16a34a' }
    case 'rejected': return { bg: '#fef2f2', pill: '#dc2626' }
    case 'completed': return { bg: '#eff6ff', pill: '#2563eb' }
    default: return { bg: '#fffbeb', pill: '#f59e0b' } // pending
  }
}

function Bookings() {
  const user = useAuthUser()
  const isAdmin = user?.role === 'admin'

  const [items, setItems] = useState<any[]>([])
  const [vehicleOptions, setVehicleOptions] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'completed'>('all')
  const [form, setForm] = useState({
    vehicleId: '',
    startDate: '',
    endDate: '',
    purpose: '',
    projectCode: '',
    costCenter: '',
  })

  const loadBookings = () => {
    setLoading(true)
    fetchBookings()
      .then(data => {
        setItems(data)
        setError('')
      })
      .catch(e => {
        setError(getErrorMessage(e, e.message))
        if (e?.response?.status === 401) {
          setTimeout(() => logout(), 1200)
        }
      })
      .finally(() => setLoading(false))
  }

  const loadVehicles = () => {
    fetchVehicles()
      .then(data => setVehicleOptions(data))
      .catch(err => console.error('Failed to load vehicles', err))
  }

  useEffect(() => {
    loadBookings()
    loadVehicles()
  }, [])

  const filteredItems = items.filter(b => (filter === 'all' ? true : b.status === filter))

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccessMsg('')
    try {
      await createBooking({
        vehicleId: Number(form.vehicleId),
        startDate: form.startDate,
        endDate: form.endDate,
        purpose: form.purpose || undefined,
        projectCode: form.projectCode || undefined,
        costCenter: form.costCenter || undefined,
      })
      setSuccessMsg('Booking request submitted')
      setForm({ vehicleId: '', startDate: '', endDate: '', purpose: '', projectCode: '', costCenter: '' })
      setShowForm(false)
      loadBookings()
    } catch (e: any) {
      setError(getErrorMessage(e, e.message))
      if (e?.response?.status === 401) {
        setTimeout(() => logout(), 1200)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleApprove = async (bookingId: number, approve: boolean) => {
    setError('')
    setSuccessMsg('')
    try {
      await approveBooking(bookingId, approve, approve ? 'Approved' : 'Rejected')
      setSuccessMsg(approve ? 'Booking approved' : 'Booking rejected')
      loadBookings()
    } catch (e: any) {
      setError(getErrorMessage(e, e.message))
    }
  }

  const handleComplete = async (bookingId: number) => {
    setError('')
    setSuccessMsg('')
    try {
      await updateBookingStatus(bookingId, 'completed')
      setSuccessMsg('Booking marked as completed')
      loadBookings()
    } catch (e: any) {
      setError(getErrorMessage(e, e.message))
    }
  }

  return (
    <PageShell title="Bookings">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 600 }}>Vehicle bookings</div>
          <div className="muted" style={{ fontSize: 13 }}>Request and approve trips for WVZ fleet.</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            className="select"
            style={{ maxWidth: 180 }}
            value={filter}
            onChange={e => setFilter(e.target.value as any)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
          </select>
          <button
            className="btn"
            onClick={() => {
              setError('')
              setSuccessMsg('')
              setShowForm(true)
            }}
          >
            New booking
          </button>
        </div>
      </div>
      {successMsg && (
        <div style={{ background: '#ecfdf3', color: '#166534', padding: 10, borderRadius: 8, marginBottom: 12 }}>
          {successMsg}
        </div>
      )}
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      {loading ? (
        <div className="muted">Loading bookings...</div>
      ) : (
        <div className="grid">
          {filteredItems.map(b => {
            const tones = statusTone(b.status)
            return (
              <div
                key={b.id}
                className="card"
                style={{ background: tones.bg, display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{b.purpose || 'Vehicle booking'}</div>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {b.projectCode && <>Project: {b.projectCode} • </>}
                      {b.costCenter && <>Cost center: {b.costCenter}</>}
                    </div>
                  </div>
                  <span
                    style={{
                      background: tones.pill,
                      color: '#fff',
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 12,
                      textTransform: 'capitalize',
                    }}
                  >
                    {b.status}
                  </span>
                </div>
                <div style={{ fontSize: 13 }}>
                  <div className="muted">From</div>
                  <div>{new Date(b.startDate).toLocaleString()}</div>
                </div>
                <div style={{ fontSize: 13 }}>
                  <div className="muted">To</div>
                  <div>{new Date(b.endDate).toLocaleString()}</div>
                </div>
                {b.Approver && (
                  <div style={{ fontSize: 13 }}>
                    <div className="muted">Approved by</div>
                    <div>{b.Approver.name} {b.Approver.email ? `• ${b.Approver.email}` : ''}</div>
                  </div>
                )}
                {b.approvedAt && (
                  <div style={{ fontSize: 13 }}>
                    <div className="muted">Approved at</div>
                    <div>{new Date(b.approvedAt).toLocaleString()}</div>
                  </div>
                )}
                {isAdmin && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    {b.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="btn"
                          style={{ background: '#16a34a' }}
                          onClick={() => handleApprove(b.id, true)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ background: '#dc2626' }}
                          onClick={() => handleApprove(b.id, false)}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {b.status === 'approved' && (
                      <button
                        type="button"
                        className="btn"
                        style={{ background: '#2563eb' }}
                        onClick={() => handleComplete(b.id)}
                      >
                        Mark completed
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
          {filteredItems.length === 0 && (
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 6 }}>No bookings yet</div>
              <div className="muted">Create a new booking request to reserve a vehicle.</div>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.32)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 30,
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 520, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 20 }}>New booking</div>
                <div className="muted" style={{ fontSize: 13 }}>Request a vehicle for a field trip.</div>
              </div>
              <button
                className="btn"
                type="button"
                style={{ background: '#6b7280', boxShadow: 'none' }}
                onClick={() => setShowForm(false)}
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="muted" style={{ fontSize: 12 }}>Vehicle *</span>
                <select
                  className="select"
                  name="vehicleId"
                  value={form.vehicleId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select vehicle</option>
                  {vehicleOptions.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.plateNumber} • {v.make} {v.model}
                    </option>
                  ))}
                </select>
                {vehicleOptions.length === 0 && (
                  <span className="muted" style={{ fontSize: 12 }}>
                    No vehicles available yet. Add vehicles first.
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="muted" style={{ fontSize: 12 }}>Start date & time *</span>
                  <input
                    className="input"
                    type="datetime-local"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="muted" style={{ fontSize: 12 }}>End date & time *</span>
                  <input
                    className="input"
                    type="datetime-local"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <input
                className="input"
                name="purpose"
                placeholder="Purpose of trip"
                value={form.purpose}
                onChange={handleChange}
              />
              <input
                className="input"
                name="projectCode"
                placeholder="Project code (optional)"
                value={form.projectCode}
                onChange={handleChange}
              />
              <input
                className="input"
                name="costCenter"
                placeholder="Cost center (optional)"
                value={form.costCenter}
                onChange={handleChange}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#9ca3af', boxShadow: 'none' }}
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={saving}
                  style={{ opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? 'Submitting...' : 'Submit booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  )
}
function Trips() {
  const [items, setItems] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const user = useAuthUser()
  useEffect(() => {
    fetchTrips()
      .then(data => { setItems(data); setError('') })
      .catch(e => setError(e?.response?.data?.error || e.message))
      .finally(() => setLoading(false))
  }, [])
  return (
    <PageShell title="Trips">
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      {loading && <div className="muted">Loading trips...</div>}
      <div className="grid">
        {items.map(t => (
          <div key={t.id} className="card">
            <div style={{ fontWeight: 700 }}>{t.date}</div>
            <div>Route: {t.route || '-'}</div>
            <div>Odo: {t.startOdometerKm} → {t.endOdometerKm} km</div>
            <div>Distance: {t.distanceKm ?? (t.endOdometerKm - t.startOdometerKm)} km</div>
            {t.fuelLiters != null && <div>Fuel: {t.fuelLiters} L</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {t.status === 'scheduled' && (user?.role === 'admin' || user?.id === t.driverId) && (
                <button className="btn" onClick={async () => {
                  try { await startTrip(t.id); setItems(await fetchTrips()) } catch (e:any) { setError(e?.response?.data?.error || e.message) }
                }}>Start</button>
              )}
              {t.status === 'in-progress' && (user?.role === 'admin' || user?.id === t.driverId) && (
                <button className="btn" onClick={async () => {
                  try { await finishTrip(t.id); setItems(await fetchTrips()) } catch (e:any) { setError(e?.response?.data?.error || e.message) }
                }}>Finish</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  )
}
function Maintenance() {
  const [items, setItems] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  useEffect(() => {
    fetchMaintenance()
      .then(setItems)
      .catch(e => setError(e?.response?.data?.error || e.message))
  }, [])
  return (
    <PageShell title="Maintenance">
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      <div className="grid">
        {items.map(m => (
          <div key={m.id} className="card">
            <div style={{ fontWeight: 700 }}>{m.type}</div>
            <div>Date: {m.date}</div>
            {m.costZmw != null && <div>Cost: ZMW {m.costZmw}</div>}
          </div>
        ))}
      </div>
    </PageShell>
  )
}
function Costs() {
  const [items, setItems] = useState<any[]>([])
  const [error, setError] = useState<string>('')
  useEffect(() => {
    fetchCosts()
      .then(setItems)
      .catch(e => setError(e?.response?.data?.error || e.message))
  }, [])
  return (
    <PageShell title="Costs">
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      <div className="grid">
        {items.map(c => (
          <div key={c.id} className="card">
            <div style={{ fontWeight: 700 }}>{c.category}</div>
            <div>Date: {c.date}</div>
            <div>Amount: ZMW {c.amountZmw}</div>
            {c.projectCode && <div>Project: {c.projectCode}</div>}
            {c.costCenter && <div>Cost Center: {c.costCenter}</div>}
          </div>
        ))}
      </div>
    </PageShell>
  )
}
function Reminders() {
  const [reminders, setReminders] = useState<any[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchRemindersAll()
      .then(data => {
        setReminders(data.reminders || [])
        setSummary(data.summary || null)
        setError('')
      })
      .catch(e => setError(e?.response?.data?.error || e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <PageShell title="Reminders">
      {error && <div style={{ color: '#b00020', marginBottom: 8 }}>{error}</div>}
      {loading ? (
        <div className="muted">Loading reminders...</div>
      ) : (
        <div>
          {summary && (
            <div style={{ marginBottom: 12 }} className="muted">Summary — license: {summary.license}, insurance: {summary.insurance}, maintenance: {summary.maintenance}, compliance: {summary.compliance}, total: {summary.total}</div>
          )}
          <div className="grid">
            {reminders.map((r: any) => (
              <div key={(r.type || '') + (r.vehicleId || '') + (r.expiryDate || r.scheduledDate || r.date || r.id || Math.random())} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 700 }}>{r.type?.replace('_', ' ') || r.maintenanceType || 'Reminder'}</div>
                  <div className="muted">{r.status || ''}</div>
                </div>
                {r.plateNumber && <div>Vehicle: {r.plateNumber}</div>}
                {r.vehicle && r.vehicle.plateNumber && <div>Vehicle: {r.vehicle.plateNumber}</div>}
                {r.expiryDate && <div>Due: {new Date(r.expiryDate).toLocaleDateString()}</div>}
                {r.scheduledDate && <div>Scheduled: {new Date(r.scheduledDate).toLocaleDateString()}</div>}
                {r.description && <div>{r.description}</div>}
              </div>
            ))}
            {reminders.length === 0 && <div className="card"><div className="muted">No reminders found</div></div>}
          </div>
        </div>
      )}
    </PageShell>
  )
}

function Login() {
  const navigate = useNavigate()
  const token = useAuthToken()
  const [email, setEmail] = useState('admin@wvz.org')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // Create admin form state
  const [showCreateAdmin, setShowCreateAdmin] = useState(false)
  const [creatorEmail, setCreatorEmail] = useState('')
  const [creatorPassword, setCreatorPassword] = useState('')
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState<'admin' | 'finance'>('admin')
  const [createAdminMsg, setCreateAdminMsg] = useState('')
  const [creatingAdmin, setCreatingAdmin] = useState(false)

  useEffect(() => {
    if (token) {
      navigate('/', { replace: true })
    }
  }, [token, navigate])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      setLoading(true)
      await login(email, password)
      navigate('/', { replace: true })
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 18,
        background: 'linear-gradient(180deg, var(--wvz-orange), var(--wvz-orange-600))',
        position: 'relative',
      }}
    >
      {/* Top-left logo for login page */}
      <img
        src={new URL('./assets/WVZ LOGO.png', import.meta.url).href}
        alt="WVZ logo"
        style={{
          position: 'absolute',
          left: 20,
          top: 20,
          width: 96,
          height: 'auto',
          objectFit: 'contain',
          borderRadius: 6,
          background: 'var(--wvz-white)',
          padding: 6,
          boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
        }}
        onError={(e: any) => { e.currentTarget.style.display = 'none' }}
      />
      <div style={{ width: '100%', maxWidth: 420, textAlign: 'center' }}>
        <div>
          <h1 style={{ margin: 0, color: 'var(--wvz-white)', fontSize: 40, fontWeight: 900, letterSpacing: 0.5 }}>Smart Fleet</h1>
          <div style={{ color: 'var(--wvz-white)', opacity: 0.95, marginTop: 8, fontSize: 20, fontWeight: 700 }}>World Vision Zambia</div>
        </div>
      </div>

      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 32, textAlign: 'center', boxShadow: '0 24px 48px rgba(15,23,42,0.12)', color: 'var(--text-dark)' }}>
        <p className="muted" style={{ marginBottom: 20, color: 'var(--text-dark)', fontWeight: 600 }}>Sign in to manage the WVZ fleet dashboard.</p>
        {error && (
          <div style={{ color: 'var(--text-dark)', background: 'rgba(0,0,0,0.06)', padding: '8px 10px', borderRadius: 8, marginBottom: 12 }}>
            {error}
          </div>
        )}
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12, textAlign: 'left' }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Email</label>
            <input className="input" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={{ color: 'var(--text-dark)' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Password</label>
            <input className="input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={{ color: 'var(--text-dark)' }} />
          </div>
          <button className="btn" type="submit" disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <div style={{ marginTop: 16, textAlign: 'left' }}>
          <button className="btn" type="button" onClick={() => { setShowCreateAdmin(s => !s); setCreateAdminMsg('') }} style={{ background: 'transparent', color: 'var(--wvz-orange)', border: '1px solid rgba(0,0,0,0.06)' }}>
            {showCreateAdmin ? 'Hide' : 'Create admin (CEO only)'}
          </button>
          {showCreateAdmin && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: 'rgba(0,0,0,0.02)' }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Creator (existing admin)</div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Your Email</label>
              <input className="input" placeholder="Creator email" value={creatorEmail} onChange={e => setCreatorEmail(e.target.value)} />
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, marginTop: 8 }}>Your Password</label>
              <input className="input" type="password" placeholder="Creator password" value={creatorPassword} onChange={e => setCreatorPassword(e.target.value)} />

              <div style={{ fontWeight: 700, margin: '12px 0 8px' }}>New admin details</div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Name</label>
              <input className="input" placeholder="Full name" value={newName} onChange={e => setNewName(e.target.value)} />
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, marginTop: 8 }}>Email</label>
              <input className="input" placeholder="Email" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, marginTop: 8 }}>Password</label>
              <input className="input" type="password" placeholder="Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
              <label style={{ display: 'block', fontSize: 13, marginBottom: 6, marginTop: 8 }}>Role</label>
              <select className="input" value={newRole} onChange={e => setNewRole(e.target.value as any)}>
                <option value="admin">Admin (department)</option>
                <option value="finance">Finance</option>
              </select>

              {createAdminMsg && <div style={{ marginTop: 8, color: creatingAdmin ? 'var(--text-dark)' : 'var(--wvz-orange)' }}>{createAdminMsg}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button className="btn" disabled={creatingAdmin} onClick={async () => {
                  setCreateAdminMsg('')
                  setCreatingAdmin(true)
                  try {
                    // simple client-side checks
                    if (!creatorEmail || !creatorPassword || !newName || !newEmail || !newPassword) throw new Error('Please fill all fields')
                    const payload = { creatorEmail, creatorPassword, name: newName, email: newEmail, password: newPassword, role: newRole }
                    // call API
                    const res = await (await import('./api')).createAdminByAdmin(payload)
                    setCreateAdminMsg('Created: ' + (res?.email || ''))
                    // clear new admin fields
                    setNewName(''); setNewEmail(''); setNewPassword('')
                  } catch (err: any) {
                    setCreateAdminMsg(err?.response?.data?.error || err.message || 'Failed to create admin')
                  } finally {
                    setCreatingAdmin(false)
                  }
                }}>Create admin</button>
                <button className="btn" type="button" onClick={() => { setShowCreateAdmin(false); setCreateAdminMsg('') }} style={{ background: 'transparent' }}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Footer info for login page */}
      <div style={{ position: 'absolute', bottom: 18, left: '50%', transform: 'translateX(-50%)', color: 'var(--wvz-white)', opacity: 0.95, fontSize: 13 }}>
        <div>© {new Date().getFullYear()} World Vision Zambia — Smart Fleet</div>
        <div style={{ marginTop: 4 }}>Support: it-support@wvz.org • Terms & Privacy</div>
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactElement }) {
  const token = useAuthToken()
  if (!token) return <Navigate to="/login" replace />
  return children
}

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/vehicles" element={<RequireAuth><Vehicles /></RequireAuth>} />
        <Route path="/bookings" element={<RequireAuth><Bookings /></RequireAuth>} />
        <Route path="/trips" element={<RequireAuth><TripsPage /></RequireAuth>} />
        <Route path="/maintenance" element={<RequireAuth><MaintenancePage /></RequireAuth>} />
        <Route path="/inspections" element={<RequireAuth><InspectionsPage /></RequireAuth>} />
        <Route path="/compliance" element={<RequireAuth><CompliancePage /></RequireAuth>} />
        <Route path="/telematics" element={<RequireAuth><Telematics /></RequireAuth>} />
        <Route path="/reports" element={<RequireAuth><ReportsPage /></RequireAuth>} />
  <Route path="/reminders" element={<RequireAuth><Reminders /></RequireAuth>} />
        <Route path="/costs" element={<RequireAuth><CostsPage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)


