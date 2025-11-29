import React, { useEffect, useState, useRef } from 'react'
import { fetchVehicles } from '../api'
import { createTelematicsPoint, fetchCurrentLocations } from '../api'

export default function Telematics() {
  const [vehicles, setVehicles] = useState<Array<any>>([])
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [status, setStatus] = useState<string>('idle')
  const [lastPosition, setLastPosition] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const [sending, setSending] = useState(false)
  const [locations, setLocations] = useState<any[]>([])

  useEffect(() => {
    fetchVehicles().then(v => setVehicles(v)).catch(() => setVehicles([]))
    loadCurrentLocations()
  }, [])

  async function loadCurrentLocations() {
    try {
      const locs = await fetchCurrentLocations()
      setLocations(locs || [])
    } catch (e: any) {
      // ignore
    }
  }

  function onPosition(position: GeolocationPosition) {
    const coords = position.coords
    const point = {
      vehicleId: vehicleId!,
      timestamp: new Date(position.timestamp).toISOString(),
      latitude: parseFloat(coords.latitude.toFixed(8)),
      longitude: parseFloat(coords.longitude.toFixed(8)),
      speed: coords.speed ?? null,
      heading: coords.heading ?? null,
      altitude: coords.altitude ?? null,
    }
    setLastPosition(point)
    // Fire-and-forget send
    sendPoint(point)
  }

  function onError(e: GeolocationPositionError) {
    setError(e.message)
    setStatus('error')
  }

  async function sendPoint(point: any) {
    if (!point || !point.vehicleId) return
    setSending(true)
    try {
      await createTelematicsPoint(point)
      // refresh latest locations list occasionally
      loadCurrentLocations()
    } catch (e: any) {
      // show error but keep tracking
      setError(e?.response?.data?.error || e.message || 'Failed to send point')
    } finally {
      setSending(false)
    }
  }

  function startTracking() {
    setError(null)
    if (!vehicleId) {
      setError('Please select a vehicle first')
      return
    }
    if (!('geolocation' in navigator)) {
      setError('Geolocation not supported by this browser')
      return
    }
    try {
      const id = navigator.geolocation.watchPosition(onPosition, onError, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }) as unknown as number
      watchIdRef.current = id
      setStatus('tracking')
    } catch (e: any) {
      setError(e.message || String(e))
    }
  }

  function stopTracking() {
    if (watchIdRef.current != null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setStatus('idle')
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Telematics</h2>
      <p className="muted">Use this page to push browser GPS points to the fleet telematics table (useful for driver phones or manual tracking).</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 18, alignItems: 'start' }}>
        <div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 6 }}>Vehicle</label>
            <select className="input" value={vehicleId ?? ''} onChange={e => setVehicleId(e.target.value ? parseInt(e.target.value) : null)}>
              <option value="">-- Select vehicle --</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>
              ))}
            </select>
          </div>

            <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={startTracking} disabled={status === 'tracking'}>Start Tracking</button>
            <button className="btn" onClick={stopTracking} disabled={status !== 'tracking'} style={{ background: 'transparent' }}>Stop</button>
            <button className="btn" onClick={() => { loadCurrentLocations(); setError(null) }} style={{ background: 'transparent' }}>Refresh Locations</button>
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700 }}>Status</div>
            <div style={{ marginTop: 6 }}>
              <div>Tracking: <strong>{status}</strong></div>
              <div>Sending: <strong>{sending ? 'yes' : 'no'}</strong></div>
              {error && <div style={{ marginTop: 8, color: 'var(--wvz-orange)' }}>{error}</div>}
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700 }}>Last position</div>
            {lastPosition ? (
              <div style={{ marginTop: 8 }}>
                <div>Lat: {lastPosition.latitude}</div>
                <div>Lng: {lastPosition.longitude}</div>
                <div>Speed: {lastPosition.speed ?? 'n/a'}</div>
                <div>Time: {lastPosition.timestamp}</div>
                <div style={{ marginTop: 8 }}>
                  <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${lastPosition.latitude},${lastPosition.longitude}`}>Open in Google Maps</a>
                </div>
              </div>
            ) : (
              <div className="muted" style={{ marginTop: 8 }}>No position yet</div>
            )}
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Current vehicle locations</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {locations.length === 0 && <div className="muted">No locations found</div>}
            {locations.map(l => (
              <div key={l.vehicleId} style={{ padding: 10, borderRadius: 8, background: '#fff', boxShadow: '0 6px 18px rgba(2,6,23,0.04)' }}>
                <div style={{ fontWeight: 800 }}>{l.plateNumber}</div>
                {l.location ? (
                  <div style={{ marginTop: 6 }}>
                    <div>Lat: {l.location.latitude}</div>
                    <div>Lng: {l.location.longitude}</div>
                    <div>Speed: {l.location.speed ?? 'n/a'}</div>
                    <div>At: {new Date(l.location.timestamp).toLocaleString()}</div>
                    <div style={{ marginTop: 6 }}><a target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${l.location.latitude},${l.location.longitude}`}>Open map</a></div>
                  </div>
                ) : (
                  <div className="muted" style={{ marginTop: 6 }}>No recent point</div>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 12 }} className="muted">Tip: On mobile, allow location permissions and keep this page open to stream coordinates to the server.</div>
        </div>
      </div>
    </div>
  )
}
