import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:8080';

export default function CaseList() {
  const navigate = useNavigate();
  const [cases,  setCases]  = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpd, setLastUpd] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/cases`);
      const d = await r.json();
      setCases(d.sort((a,b) => new Date(b.createdAt||0) - new Date(a.createdAt||0)));
      setLastUpd(new Date().toLocaleTimeString());
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const cnt = s => cases.filter(c => c.caseStatus === s).length;

  const filtered = cases.filter(c => {
    const mf = filter === 'ALL' || c.caseStatus === filter;
    const ms = !search ||
      c.username?.toLowerCase().includes(search.toLowerCase()) ||
      c.caseId?.toLowerCase().includes(search.toLowerCase());
    return mf && ms;
  });

  const statusBadge = s => ({
    'OPEN':           <span className="badge badge-warning">Open</span>,
    'CONFIRMED_FAKE': <span className="badge badge-danger">Confirmed Fake</span>,
    'GENUINE':        <span className="badge badge-success">Genuine</span>,
    'MONITORING':     <span className="badge badge-info">Monitoring</span>,
  }[s] || <span className="badge badge-neutral">{s}</span>);

  const priorityBadge = p => ({
    'HIGH':   <span className="badge badge-danger">High</span>,
    'MEDIUM': <span className="badge badge-warning">Medium</span>,
    'LOW':    <span className="badge badge-success">Low</span>,
  }[p] || <span className="badge badge-neutral">{p||'—'}</span>);

  const prob = p => p || 0;
  const pcol = p => p >= 0.7 ? 'var(--danger)' : p >= 0.4 ? 'var(--warning)' : 'var(--success)';
  const pcls = p => p >= 0.7 ? 'danger' : p >= 0.4 ? 'warning' : 'success';

  return (
    <div className="page-content">

      {/* Header */}
      <div className="page-hd fade-up" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-hd-title">Case Files</h1>
          <p className="page-hd-sub">All investigation records — past and present</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {lastUpd && (
            <div style={{ fontSize: '11px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '5px', fontFamily: 'var(--font-mono)' }}>
              <span className="status-dot live"/> Updated {lastUpd}
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={load}>↺ Refresh</button>
          <button className="btn btn-gold btn-sm" onClick={() => navigate('/analyze')}>+ New Scan</button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '12px', marginBottom: '24px' }} className="fade-up-1">
        {[
          { label: 'Total Cases',    val: cases.length,            type: 'gold'   },
          { label: 'Open',           val: cnt('OPEN'),             type: 'warn'   },
          { label: 'Confirmed Fake', val: cnt('CONFIRMED_FAKE'),   type: 'danger' },
          { label: 'Genuine',        val: cnt('GENUINE'),          type: 'good'   },
          { label: 'Blockchain ✓',   val: cases.filter(c=>c.blockchainVerified).length, type: 'info' },
        ].map(k => (
          <div key={k.label} className={`kpi-card ${k.type}`}>
            <div className="kpi-value" style={{ fontSize: '28px' }}>{loading ? '—' : k.val}</div>
            <div className="kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '12px', flexWrap: 'wrap' }} className="fade-up-2">
        <div className="tab-bar">
          {['ALL','OPEN','CONFIRMED_FAKE','GENUINE','MONITORING'].map(f => (
            <button key={f} className={`tab-btn ${filter===f?'active':''}`} onClick={() => setFilter(f)}>
              {f === 'ALL' ? 'All Cases' : f === 'CONFIRMED_FAKE' ? 'Confirmed Fake' : f.charAt(0) + f.slice(1).toLowerCase()}
              {f !== 'ALL' && <span style={{ marginLeft: '5px', opacity: 0.6 }}>({cnt(f)})</span>}
            </button>
          ))}
        </div>
        <input
          className="form-input"
          style={{ width: '240px' }}
          placeholder="Search by username or case ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="glass-card fade-up-3" style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '600' }}>
            {filtered.length} records {filter !== 'ALL' && `· ${filter}`} {search && `· "${search}"`}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Auto-refreshes every 10s
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', color: 'var(--text-muted)' }}>
            <span className="spinner"/> Loading case registry...
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">☰</div>
            <div className="empty-title">{search ? 'No matching cases' : 'No cases yet'}</div>
            <div className="empty-sub">
              {search ? 'Try a different search term' : 'Scan accounts to auto-generate cases for high-risk profiles'}
            </div>
          </div>
        ) : (
          <table className="pro-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Username</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Fake Probability</th>
                <th>Blockchain</th>
                <th>Officer</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const p = prob(c.fakeProbability);
                return (
                  <tr key={c.id} onClick={() => navigate(`/cases/${c.caseId}`)}>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--gold-400)', fontWeight: '600' }}>
                        {c.caseId}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: '500' }}>
                        @{c.username}
                      </span>
                    </td>
                    <td>{priorityBadge(c.priority)}</td>
                    <td>{statusBadge(c.caseStatus)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '140px' }}>
                        <div className="prog-bar" style={{ flex: 1 }}>
                          <div className={`prog-fill ${pcls(p)}`} style={{ width: `${Math.round(p*100)}%` }}/>
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: pcol(p), minWidth: '34px', fontWeight: '600' }}>
                          {Math.round(p*100)}%
                        </span>
                      </div>
                    </td>
                    <td>
                      {c.blockchainVerified
                        ? <span className="badge badge-success">✓ Verified</span>
                        : <span className="badge badge-neutral">Pending</span>
                      }
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                      {c.officerId || 'AUTO'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); navigate(`/cases/${c.caseId}`); }}>
                        View →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
