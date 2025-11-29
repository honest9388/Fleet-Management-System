import React, { useEffect, useState } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { fetchVehicles, fetchBookings, fetchTrips, fetchMaintenance, fetchCosts } from '../api'

export function Dashboard() {
  const [stats, setStats] = useState({
    totalVehicles: 0,
    activeBookings: 0,
    pendingBookings: 0,
    totalTrips: 0,
    totalCosts: 0,
    maintenanceDue: 0,
  })
  const [costData, setCostData] = useState<any[]>([])
  const [vehicleUsage, setVehicleUsage] = useState<any[]>([])
  const [bookingStatus, setBookingStatus] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [vehicles, bookings, trips, maintenance, costs] = await Promise.all([
        fetchVehicles(),
        fetchBookings(),
        fetchTrips(),
        fetchMaintenance(),
        fetchCosts(),
      ])

      // Calculate statistics
      const now = new Date()
      const activeBookings = bookings.filter((b: any) => {
        const start = new Date(b.startDate)
        const end = new Date(b.endDate)
        return b.status === 'approved' && start <= now && end >= now
      })

      const pendingBookings = bookings.filter((b: any) => b.status === 'pending')

      // Maintenance due (license/insurance expiring in next 30 days)
      const maintenanceDue = vehicles.filter((v: any) => {
        if (!v.licenseExpiry && !v.insuranceExpiry) return false
        const licenseExp = v.licenseExpiry ? new Date(v.licenseExpiry) : null
        const insuranceExp = v.insuranceExpiry ? new Date(v.insuranceExpiry) : null
        const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        return (
          (licenseExp && licenseExp <= thirtyDaysFromNow) ||
          (insuranceExp && insuranceExp <= thirtyDaysFromNow)
        )
      }).length

      const totalCosts = costs.reduce((sum: number, c: any) => sum + parseFloat(c.amountZmw || 0), 0)

      setStats({
        totalVehicles: vehicles.length,
        activeBookings: activeBookings.length,
        pendingBookings: pendingBookings.length,
        totalTrips: trips.length,
        totalCosts,
        maintenanceDue,
      })

      // Cost data by category (last 6 months)
      const costByCategory: any = {}
      costs.forEach((c: any) => {
        const category = c.category || 'other'
        costByCategory[category] = (costByCategory[category] || 0) + parseFloat(c.amountZmw || 0)
      })
      setCostData(
        Object.entries(costByCategory).map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value: Math.round(value as number),
        }))
      )

      // Vehicle usage (top 5 vehicles by trip count)
      const vehicleTripCounts: any = {}
      trips.forEach((t: any) => {
        vehicleTripCounts[t.vehicleId] = (vehicleTripCounts[t.vehicleId] || 0) + 1
      })
      const vehicleUsageData = vehicles
        .map((v: any) => ({
          name: v.plateNumber,
          trips: vehicleTripCounts[v.id] || 0,
        }))
        .sort((a, b) => b.trips - a.trips)
        .slice(0, 5)
      setVehicleUsage(vehicleUsageData)

      // Booking status distribution
      const statusCounts: any = {}
      bookings.forEach((b: any) => {
        statusCounts[b.status] = (statusCounts[b.status] || 0) + 1
      })
      setBookingStatus(
        Object.entries(statusCounts).map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value,
        }))
      )
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container">
        <h2>Dashboard</h2>
        <div className="card">Loading...</div>
      </div>
    )
  }

  const COLORS = ['#f36f21', '#e65d09', '#c44f08', '#ffa366', '#ff8c42']

  return (
    <div className="container">
      <h2>Dashboard</h2>

      {/* Statistics Cards */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: '24px' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: 700, color: 'var(--wvz-orange)' }}>{stats.totalVehicles}</div>
          <div className="muted">Total Vehicles</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: 700, color: 'var(--wvz-orange)' }}>{stats.activeBookings}</div>
          <div className="muted">Active Bookings</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: 700, color: '#ef4444' }}>{stats.pendingBookings}</div>
          <div className="muted">Pending Approvals</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: 700, color: 'var(--wvz-orange)' }}>{stats.totalTrips}</div>
          <div className="muted">Total Trips</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: 700, color: '#10b981' }}>ZMW {stats.totalCosts.toLocaleString()}</div>
          <div className="muted">Total Costs</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: 700, color: stats.maintenanceDue > 0 ? '#ef4444' : '#10b981' }}>
            {stats.maintenanceDue}
          </div>
          <div className="muted">Maintenance Due</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        {/* Cost by Category */}
        <div className="card">
          <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Costs by Category</h3>
          {costData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={costData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {costData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `ZMW ${value.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No cost data available</div>
          )}
        </div>

        {/* Vehicle Usage */}
        <div className="card">
          <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Top Vehicles by Usage</h3>
          {vehicleUsage.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={vehicleUsage}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="trips" fill="var(--wvz-orange)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No trip data available</div>
          )}
        </div>

        {/* Booking Status */}
        <div className="card">
          <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Booking Status Distribution</h3>
          {bookingStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={bookingStatus}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="var(--wvz-orange)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No booking data available</div>
          )}
        </div>
      </div>
    </div>
  )
}

