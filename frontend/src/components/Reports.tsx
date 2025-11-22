import React, { useMemo, useState } from 'react'
import { fetchCostReport, fetchComplianceReport, fetchVehicles } from '../api'

const costCategories = ['fuel', 'maintenance', 'toll', 'parking', 'other']

export function Reports() {
  const today = new Date().toISOString().split('T')[0]
  const firstOfMonth = new Date()
  firstOfMonth.setDate(1)
  const firstDay = firstOfMonth.toISOString().split('T')[0]

  const [vehicles, setVehicles] = useState<any[]>([])
  const [costInputs, setCostInputs] = useState({
    startDate: firstDay,
    endDate: today,
    vehicleId: '',
    category: '',
    projectCode: '',
    costCenter: '',
  })
  const [costReport, setCostReport] = useState<any | null>(null)
  const [costLoading, setCostLoading] = useState(false)
  const [costError, setCostError] = useState('')

  const [complianceInputs, setComplianceInputs] = useState({
    startDate: '',
    endDate: '',
    status: '',
    severity: '',
    type: '',
  })
  const [complianceReport, setComplianceReport] = useState<any | null>(null)
  const [complianceLoading, setComplianceLoading] = useState(false)
  const [complianceError, setComplianceError] = useState('')

  React.useEffect(() => {
    fetchVehicles()
      .then(setVehicles)
      .catch(() => setVehicles([]))
  }, [])

  async function handleFetchCost(e: React.FormEvent) {
    e.preventDefault()
    if (!costInputs.startDate || !costInputs.endDate) {
      setCostError('Start and end date are required')
      return
    }
    setCostLoading(true)
    setCostError('')
    try {
      const data = await fetchCostReport({
        startDate: costInputs.startDate,
        endDate: costInputs.endDate,
        vehicleId: costInputs.vehicleId ? Number(costInputs.vehicleId) : undefined,
        category: costInputs.category || undefined,
        projectCode: costInputs.projectCode || undefined,
        costCenter: costInputs.costCenter || undefined,
      })
      setCostReport(data)
    } catch (e: any) {
      setCostError(e?.response?.data?.error || e.message)
    } finally {
      setCostLoading(false)
    }
  }

  async function handleFetchCompliance(e: React.FormEvent) {
    e.preventDefault()
    setComplianceLoading(true)
    setComplianceError('')
    try {
      const data = await fetchComplianceReport({
        startDate: complianceInputs.startDate || undefined,
        endDate: complianceInputs.endDate || undefined,
        status: complianceInputs.status || undefined,
        severity: complianceInputs.severity || undefined,
        type: complianceInputs.type || undefined,
      })
      setComplianceReport(data)
    } catch (e: any) {
      setComplianceError(e?.response?.data?.error || e.message)
    } finally {
      setComplianceLoading(false)
    }
  }

  const costSummaryRows = useMemo(() => {
    if (!costReport?.summary) return []
    return costReport.summary
  }, [costReport])

  const complianceSummaryRows = useMemo(() => {
    if (!complianceReport?.summary) return []
    return complianceReport.summary
  }, [complianceReport])

  return (
    <div className="container" style={{ display: 'grid', gap: 24 }}>
      <section className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0 }}>Cost & Finance Report</h2>
            <div className="muted" style={{ fontSize: 13 }}>Exportable summary of fleet spending by category, project, and cost center.</div>
          </div>
        </div>
        <form onSubmit={handleFetchCost} className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Start date *</label>
            <input className="input" type="date" value={costInputs.startDate} onChange={e => setCostInputs(prev => ({ ...prev, startDate: e.target.value }))} required />
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>End date *</label>
            <input className="input" type="date" value={costInputs.endDate} onChange={e => setCostInputs(prev => ({ ...prev, endDate: e.target.value }))} required />
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Vehicle</label>
            <select className="select" value={costInputs.vehicleId} onChange={e => setCostInputs(prev => ({ ...prev, vehicleId: e.target.value }))}>
              <option value="">All vehicles</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber}</option>)}
            </select>
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Category</label>
            <select className="select" value={costInputs.category} onChange={e => setCostInputs(prev => ({ ...prev, category: e.target.value }))}>
              <option value="">All categories</option>
              {costCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Project code</label>
            <input className="input" value={costInputs.projectCode} onChange={e => setCostInputs(prev => ({ ...prev, projectCode: e.target.value }))} placeholder="e.g. WVZ-2025-01" />
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Cost center</label>
            <input className="input" value={costInputs.costCenter} onChange={e => setCostInputs(prev => ({ ...prev, costCenter: e.target.value }))} placeholder="e.g. HQ-FIN" />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn" type="submit" disabled={costLoading}>
              {costLoading ? 'Loading...' : 'Generate report'}
            </button>
          </div>
        </form>
        {costError && <div style={{ color: '#b00020', marginTop: 12 }}>{costError}</div>}
        {costReport && (
          <div style={{ marginTop: 20, display: 'grid', gap: 16 }}>
            <div className="card" style={{ padding: 16, background: '#f8fafc' }}>
              <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6, color: '#475569' }}>Total spend</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>ZMW {Number(costReport?.total || 0).toLocaleString()}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                Period: {costReport?.period?.startDate} → {costReport?.period?.endDate}
              </div>
            </div>
            <div className="card" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', fontSize: 13, color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '8px 4px' }}>Category</th>
                    <th style={{ padding: '8px 4px' }}>Project</th>
                    <th style={{ padding: '8px 4px' }}>Cost center</th>
                    <th style={{ padding: '8px 4px' }}>Transactions</th>
                    <th style={{ padding: '8px 4px' }}>Amount (ZMW)</th>
                  </tr>
                </thead>
                <tbody>
                  {costSummaryRows.map((row: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 4px' }}>{row.category || '—'}</td>
                      <td style={{ padding: '8px 4px' }}>{row.projectCode || '—'}</td>
                      <td style={{ padding: '8px 4px' }}>{row.costCenter || '—'}</td>
                      <td style={{ padding: '8px 4px' }}>{row.count}</td>
                      <td style={{ padding: '8px 4px', fontWeight: 600 }}>{Number(row.totalAmount || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                  {costSummaryRows.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 12 }}>No summary data</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => downloadCsv(costReport?.costs || [], 'cost-report.csv')}>
              Download detail CSV
            </button>
          </div>
        )}
      </section>

      <section className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0 }}>Compliance & Incident Report</h2>
            <div className="muted" style={{ fontSize: 13 }}>Monitor open violations, expiries, and resolved incidents.</div>
          </div>
        </div>
        <form onSubmit={handleFetchCompliance} className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Start date</label>
            <input className="input" type="date" value={complianceInputs.startDate} onChange={e => setComplianceInputs(prev => ({ ...prev, startDate: e.target.value }))} />
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>End date</label>
            <input className="input" type="date" value={complianceInputs.endDate} onChange={e => setComplianceInputs(prev => ({ ...prev, endDate: e.target.value }))} />
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Status</label>
            <select className="select" value={complianceInputs.status} onChange={e => setComplianceInputs(prev => ({ ...prev, status: e.target.value }))}>
              <option value="">Any</option>
              <option value="active">Active</option>
              <option value="warning">Warning</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Severity</label>
            <select className="select" value={complianceInputs.severity} onChange={e => setComplianceInputs(prev => ({ ...prev, severity: e.target.value }))}>
              <option value="">Any</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="muted" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Type</label>
            <select className="select" value={complianceInputs.type} onChange={e => setComplianceInputs(prev => ({ ...prev, type: e.target.value }))}>
              <option value="">Any</option>
              <option value="license_expiry">License expiry</option>
              <option value="insurance_expiry">Insurance expiry</option>
              <option value="violation">Violation</option>
              <option value="accident">Accident</option>
              <option value="license_suspension">License suspension</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn" type="submit" disabled={complianceLoading}>
              {complianceLoading ? 'Loading...' : 'Generate report'}
            </button>
          </div>
        </form>
        {complianceError && <div style={{ color: '#b00020', marginTop: 12 }}>{complianceError}</div>}
        {complianceReport && (
          <div style={{ marginTop: 20, display: 'grid', gap: 16 }}>
            <div className="card" style={{ padding: 16, background: '#f1f5f9' }}>
              <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6, color: '#475569' }}>Records</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{Number(complianceReport?.compliance?.length || 0).toLocaleString()}</div>
              <div className="muted" style={{ fontSize: 12 }}>Filters applied: {complianceInputs.status || 'any'} status, {complianceInputs.severity || 'any'} severity.</div>
            </div>
            <div className="card" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', fontSize: 13, color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '8px 4px' }}>Type</th>
                    <th style={{ padding: '8px 4px' }}>Status</th>
                    <th style={{ padding: '8px 4px' }}>Severity</th>
                    <th style={{ padding: '8px 4px' }}>Count</th>
                  </tr>
                </thead>
                <tbody>
                  {complianceSummaryRows.map((row: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 4px' }}>{row.type}</td>
                      <td style={{ padding: '8px 4px', textTransform: 'capitalize' }}>{row.status}</td>
                      <td style={{ padding: '8px 4px', textTransform: 'capitalize' }}>{row.severity}</td>
                      <td style={{ padding: '8px 4px', fontWeight: 600 }}>{row.count}</td>
                    </tr>
                  ))}
                  {complianceSummaryRows.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 12 }}>No summary data</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => downloadCsv(complianceReport?.compliance || [], 'compliance-report.csv')}>
              Download detail CSV
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

function downloadCsv(rows: Record<string, any>[], filename: string) {
  if (!rows || rows.length === 0) return
  const headers = Object.keys(rows[0])
  const csvLines = [headers.join(',')]
  rows.forEach(row => {
    csvLines.push(headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','))
  })
  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}


