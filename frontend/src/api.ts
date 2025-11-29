import axios from 'axios'

export const AUTH_EVENT = 'auth-token-change'
const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

const apiBase = (import.meta as any).env?.VITE_API_URL || 'http://localhost:4000'

export const api = axios.create({
  baseURL: apiBase.replace(/\/$/, '') + '/api',
})

function emitAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EVENT))
  }
}

export function setAuthToken(token?: string) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    delete api.defaults.headers.common['Authorization']
    localStorage.removeItem(TOKEN_KEY)
  }
  emitAuthChange()
}

export function setAuthUser(user?: any) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  } else {
    localStorage.removeItem(USER_KEY)
  }
  emitAuthChange()
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY)
  return raw ? JSON.parse(raw) : null
}

// Load token on boot
const existing = localStorage.getItem(TOKEN_KEY)
if (existing) setAuthToken(existing)

export function logout() {
  setAuthToken()
  setAuthUser()
  window.location.href = '/login'
}

// Auth
export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password })
  setAuthToken(data.token)
  setAuthUser(data.user)
  return data
}

// Admin creation by existing admin (used on login page): creator provides their own credentials
export async function createAdminByAdmin(payload: {
  creatorEmail: string
  creatorPassword: string
  name: string
  email: string
  password: string
  role: 'admin' | 'finance'
}) {
  const { data } = await api.post('/auth/create-admin-by-admin', payload)
  return data
}

// Vehicles
export async function fetchVehicles() {
  const { data } = await api.get('/vehicles')
  if (Array.isArray(data)) return data
  return data?.data ?? []
}

export async function createVehicle(vehicle: {
  plateNumber: string
  make: string
  model: string
  year?: number
  fuelType?: 'petrol' | 'diesel' | 'hybrid' | 'electric'
  licenseExpiry?: string
  insuranceExpiry?: string
  odometerKm?: number
}) {
  const { data } = await api.post('/vehicles', vehicle)
  return data
}

// Bookings
export async function fetchBookings() {
  const { data } = await api.get('/bookings')
  if (Array.isArray(data)) return data
  return data?.data ?? []
}

export async function createBooking(booking: {
  vehicleId: number
  startDate: string
  endDate: string
  purpose?: string
  projectCode?: string
  costCenter?: string
}) {
  const { data } = await api.post('/bookings', booking)
  return data
}

export async function approveBooking(id: number, approve: boolean, note?: string) {
  const { data } = await api.post(`/bookings/${id}/approve`, { approve, note })
  return data
}

export async function updateBookingStatus(id: number, status: 'pending' | 'approved' | 'rejected' | 'completed') {
  const { data } = await api.patch(`/bookings/${id}/status`, { status })
  return data
}

// Trips
export async function fetchTrips() {
  const { data } = await api.get('/trips')
  if (Array.isArray(data)) return data
  return data?.data ?? []
}

// Dashboard
export async function fetchDashboardStats(params?: { startDate?: string, endDate?: string }) {
  const qs = [] as string[]
  if (params?.startDate) qs.push(`startDate=${encodeURIComponent(params.startDate)}`)
  if (params?.endDate) qs.push(`endDate=${encodeURIComponent(params.endDate)}`)
  const q = qs.length ? `?${qs.join('&')}` : ''
  const { data } = await api.get(`/dashboard/stats${q}`)
  return data
}

export async function fetchRecentActivity(limit = 10) {
  const { data } = await api.get(`/dashboard/recent-activity?limit=${limit}`)
  return data
}

export async function fetchVehicleUtilization(params?: { startDate?: string, endDate?: string }) {
  const qs = [] as string[]
  if (params?.startDate) qs.push(`startDate=${encodeURIComponent(params.startDate)}`)
  if (params?.endDate) qs.push(`endDate=${encodeURIComponent(params.endDate)}`)
  const q = qs.length ? `?${qs.join('&')}` : ''
  const { data } = await api.get(`/dashboard/vehicle-utilization${q}`)
  return data
}

// Telematics
export async function createTelematicsPoint(point: {
  vehicleId: number
  tripId?: number | null
  timestamp?: string
  latitude: number
  longitude: number
  speed?: number | null
  heading?: number | null
  altitude?: number | null
  fuelLevel?: number | null
  odometerKm?: number | null
  eventType?: string | null
  metadata?: any
}) {
  const { data } = await api.post('/telematics', point)
  return data
}

export async function fetchCurrentLocations(vehicleId?: number) {
  const q = vehicleId ? `?vehicleId=${vehicleId}` : ''
  const { data } = await api.get(`/telematics/current-locations${q}`)
  return data
}

export async function createTrip(trip: {
  vehicleId: number
  bookingId?: number
  date: string
  startOdometerKm: number
  endOdometerKm: number
  startLocation?: string
  endLocation?: string
  route?: string
  purpose?: string
  projectCode?: string
  costCenter?: string
  fuelLiters?: number
  fuelReceipt?: File
}) {
  const formData = new FormData()
  Object.entries(trip).forEach(([key, value]) => {
    if (key !== 'fuelReceipt' && value != null) {
      formData.append(key, value.toString())
    }
  })
  if (trip.fuelReceipt) {
    formData.append('fuelReceipt', trip.fuelReceipt)
  }
  const { data } = await api.post('/trips', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function startTrip(id: number, payload?: { startOdometerKm?: number, startTime?: string }) {
  const { data } = await api.post(`/trips/${id}/start`, payload || {})
  return data
}

export async function finishTrip(id: number, payload?: { endOdometerKm?: number, endTime?: string }) {
  const { data } = await api.post(`/trips/${id}/finish`, payload || {})
  return data
}

// Inspections
export async function fetchInspections(params?: {
  vehicleId?: number
  tripId?: number
  type?: string
  status?: string
  limit?: number
  offset?: number
}) {
  const { data } = await api.get('/inspections', { params })
  if (Array.isArray(data)) {
    return { data, total: data.length }
  }
  return data
}

export async function createInspection(inspection: {
  vehicleId: number
  tripId?: number
  date: string
  type: 'pre-trip' | 'post-trip' | 'periodic' | 'incident'
  odometerKm?: number
  status?: 'passed' | 'failed' | 'conditional'
  notes?: string
  issues?: string[]
  photos?: File[]
  videos?: File[]
}) {
  const formData = new FormData()
  formData.append('vehicleId', inspection.vehicleId.toString())
  if (inspection.tripId) formData.append('tripId', inspection.tripId.toString())
  formData.append('date', inspection.date)
  formData.append('type', inspection.type)
  if (inspection.odometerKm != null) formData.append('odometerKm', inspection.odometerKm.toString())
  if (inspection.status) formData.append('status', inspection.status)
  if (inspection.notes) formData.append('notes', inspection.notes)
  inspection.issues?.forEach(issue => formData.append('issues', issue))
  inspection.photos?.forEach(file => formData.append('photos', file))
  inspection.videos?.forEach(file => formData.append('videos', file))
  const { data } = await api.post('/inspections', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function updateInspection(id: number, inspection: {
  date?: string
  type?: 'pre-trip' | 'post-trip' | 'periodic' | 'incident'
  odometerKm?: number
  status?: 'passed' | 'failed' | 'conditional'
  notes?: string
  issues?: string[]
  photos?: File[]
  videos?: File[]
}) {
  const formData = new FormData()
  if (inspection.date) formData.append('date', inspection.date)
  if (inspection.type) formData.append('type', inspection.type)
  if (inspection.odometerKm != null) formData.append('odometerKm', inspection.odometerKm.toString())
  if (inspection.status) formData.append('status', inspection.status)
  if (inspection.notes != null) formData.append('notes', inspection.notes)
  inspection.issues?.forEach(issue => formData.append('issues', issue))
  inspection.photos?.forEach(file => formData.append('photos', file))
  inspection.videos?.forEach(file => formData.append('videos', file))
  const { data } = await api.patch(`/inspections/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteInspection(id: number) {
  const { data } = await api.delete(`/inspections/${id}`)
  return data
}

// Maintenance
export async function fetchMaintenance() {
  const { data } = await api.get('/maintenance')
  if (Array.isArray(data)) return data
  return data?.data ?? []
}

// Reminders
export async function fetchReminders() {
  const { data } = await api.get('/reminders')
  return data
}

export async function fetchRemindersAll(days = 30) {
  const { data } = await api.get(`/reminders/all?days=${days}`)
  return data
}

export async function createMaintenance(maintenance: {
  vehicleId: number
  date: string
  type: 'service' | 'repair' | 'inspection' | 'license' | 'insurance'
  notes?: string
  costZmw?: number
  receipt?: File
  attachments?: File[]
  status?: 'scheduled' | 'completed' | 'cancelled'
  scheduledFor?: string
  projectCode?: string
  costCenter?: string
}) {
  const formData = new FormData()
  Object.entries(maintenance).forEach(([key, value]) => {
    if ((key !== 'receipt' && key !== 'attachments') && value != null) {
      formData.append(key, value.toString())
    }
  })
  if (maintenance.receipt) {
    formData.append('receipt', maintenance.receipt)
  }
  if (maintenance.attachments && maintenance.attachments.length) {
    maintenance.attachments.forEach((f) => formData.append('attachments', f))
  }
  const { data } = await api.post('/maintenance', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function updateMaintenance(id: number, maintenance: {
  date?: string
  type?: 'service' | 'repair' | 'inspection' | 'license' | 'insurance'
  notes?: string
  costZmw?: number
  receipt?: File
  attachments?: File[]
  status?: 'scheduled' | 'completed' | 'cancelled'
  scheduledFor?: string
  projectCode?: string
  costCenter?: string
}) {
  const formData = new FormData()
  Object.entries(maintenance).forEach(([key, value]) => {
    if ((key !== 'receipt' && key !== 'attachments') && value != null) {
      formData.append(key, value.toString())
    }
  })
  if ((maintenance as any).receipt) formData.append('receipt', (maintenance as any).receipt)
  if (maintenance.attachments && maintenance.attachments.length) {
    maintenance.attachments.forEach((f) => formData.append('attachments', f))
  }
  const { data } = await api.patch(`/maintenance/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  return data
}

export async function markMaintenanceCompleted(id: number) {
  const { data } = await api.patch(`/maintenance/${id}`, { status: 'completed' })
  return data
}

// Reports
export async function fetchInspectionReport(params: {
  startDate: string
  endDate: string
  vehicleId?: number
  type?: string
  status?: string
}) {
  const { data } = await api.get('/reports/inspections', { params })
  return data
}

export async function fetchComplianceReport(params: {
  startDate?: string
  endDate?: string
  status?: string
  severity?: string
  type?: string
}) {
  const { data } = await api.get('/reports/compliance', { params })
  return data
}

export async function fetchCostReport(params: {
  startDate: string
  endDate: string
  vehicleId?: number
  projectCode?: string
  costCenter?: string
  category?: string
}) {
  const { data } = await api.get('/reports/costs', { params })
  return data
}

// Compliance
export async function fetchCompliance(params?: {
  vehicleId?: number
  driverId?: number
  type?: string
  status?: string
  severity?: string
  limit?: number
  offset?: number
}) {
  const { data } = await api.get('/compliance', { params })
  if (Array.isArray(data)) {
    return { data, total: data.length }
  }
  return data
}

export async function createCompliance(record: {
  vehicleId?: number
  driverId?: number
  type: 'license_expiry' | 'insurance_expiry' | 'violation' | 'accident' | 'license_suspension'
  date: string
  expiryDate?: string
  description?: string
  severity?: 'low' | 'medium' | 'high' | 'critical'
  status?: 'active' | 'resolved' | 'warning'
  documents?: File[]
}) {
  const formData = new FormData()
  if (record.vehicleId) formData.append('vehicleId', record.vehicleId.toString())
  if (record.driverId) formData.append('driverId', record.driverId.toString())
  formData.append('type', record.type)
  formData.append('date', record.date)
  if (record.expiryDate) formData.append('expiryDate', record.expiryDate)
  if (record.description) formData.append('description', record.description)
  if (record.severity) formData.append('severity', record.severity)
  if (record.status) formData.append('status', record.status)
  record.documents?.forEach(file => formData.append('documents', file))
  const { data } = await api.post('/compliance', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function updateCompliance(id: number, payload: {
  type?: 'license_expiry' | 'insurance_expiry' | 'violation' | 'accident' | 'license_suspension'
  date?: string
  expiryDate?: string
  description?: string
  severity?: 'low' | 'medium' | 'high' | 'critical'
  status?: 'active' | 'resolved' | 'warning'
  documents?: File[]
}) {
  if (payload.documents && payload.documents.length > 0) {
    const formData = new FormData()
    Object.entries(payload).forEach(([key, value]) => {
      if (key === 'documents' || value == null) return
      formData.append(key, value.toString())
    })
    payload.documents.forEach(file => formData.append('documents', file))
    const { data } = await api.patch(`/compliance/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  }
  const body: any = { ...payload }
  if (body.documents) delete body.documents
  const { data } = await api.patch(`/compliance/${id}`, body)
  return data
}

export async function deleteCompliance(id: number) {
  const { data } = await api.delete(`/compliance/${id}`)
  return data
}

// Costs
export async function fetchCosts() {
  const { data } = await api.get('/costs')
  if (Array.isArray(data)) return data
  return data?.data ?? []
}

export async function createCost(cost: {
  vehicleId: number
  date: string
  category: 'fuel' | 'maintenance' | 'toll' | 'parking' | 'other'
  amountZmw: number
  notes?: string
  projectCode?: string
  costCenter?: string
}) {
  // Support optional receipt file: if provided, send multipart/form-data
  const anyCost = cost as any
  if (anyCost.receipt) {
    const formData = new FormData()
    Object.entries(cost).forEach(([k, v]) => {
      if (v != null) formData.append(k, v.toString())
    })
    formData.append('receipt', anyCost.receipt)
    const { data } = await api.post('/costs', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    return data
  }
  const { data } = await api.post('/costs', cost)
  return data
}

export async function deleteCost(id: number) {
  const { data } = await api.delete(`/costs/${id}`)
  return data
}

// Helper to get upload URL
export function getUploadUrl(path: string) {
  if (!path) return null
  if (path.startsWith('http')) return path
  return `${apiBase}${path}`
}



