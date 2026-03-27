// import React, { useState, useEffect } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';

// const API = 'http://localhost:8080';

// export default function CaseDetail() {
//   const { caseId } = useParams();
//   const navigate = useNavigate();

//   const [caseData,  setCaseData]  = useState(null);
//   const [loading,   setLoading]   = useState(true);
//   const [error,     setError]     = useState('');
//   const [decision,  setDecision]  = useState('');
//   const [note,      setNote]      = useState('');
//   const [officerId, setOfficerId] = useState('');
//   const [alert,     setAlert]     = useState(null);
//   const [integrity, setIntegrity] = useState(null);
//   const [busy,      setBusy]      = useState('');

//   const fetchCase = async () => {
//     try {
//       const r = await fetch(`${API}/api/cases/${caseId}`);
//       if (!r.ok) throw new Error();
//       const d = await r.json();
//       setCaseData(d);
//       setDecision(d.caseStatus || 'OPEN');
//       setNote(d.investigatorNote || '');
//     } catch { setError('Case not found'); }
//     setLoading(false);
//   };

//   useEffect(() => { fetchCase(); }, [caseId]);

//   const toast = (msg, type = 'success') => {
//     setAlert({ msg, type });
//     setTimeout(() => setAlert(null), 4000);
//   };

//   const updateDecision = async () => {
//     setBusy('update');
//     try {
//       const r = await fetch(`${API}/api/cases/${caseId}/decision`, {
//         method: 'PUT', headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ decision, note }),
//       });
//       if (!r.ok) throw new Error();
//       const updated = await r.json();
//       setCaseData(updated);
//       toast('Decision updated successfully');
//     } catch { toast('Update failed', 'danger'); }
//     setBusy('');
//   };

//   const anchor = async () => {
//     if (!officerId) return toast('Enter Officer ID to anchor', 'warning');
//     setBusy('anchor');
//     try {
//       const r = await fetch(`${API}/api/cases/${caseId}/verify`, {
//         method: 'POST', headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ officerId }),
//       });
//       if (!r.ok) throw new Error();
//       const updated = await r.json();
//       setCaseData(updated);
//       toast('Report anchored to blockchain successfully');
//     } catch { toast('Anchor failed', 'danger'); }
//     setBusy('');
//   };

//   const checkIntegrity = async () => {
//     setBusy('integrity');
//     try {
//       const r = await fetch(`${API}/api/cases/${caseId}/integrity`);
//       setIntegrity(await r.json());
//     } catch { toast('Integrity check failed', 'danger'); }
//     setBusy('');
//   };

//   if (loading) return (
//     <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
//       <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
//         <span className="spinner" style={{ width: '32px', height: '32px', display: 'block', margin: '0 auto 16px' }}/>
//         <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>Loading case data...</div>
//       </div>
//     </div>
//   );

//   if (error) return (
//     <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
//       <div style={{ textAlign: 'center' }}>
//         <div style={{ fontSize: '48px', opacity: 0.2, marginBottom: '16px' }}>☰</div>
//         <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
//           {error}
//         </div>
//         <button className="btn btn-ghost" onClick={() => navigate('/cases')}>
//           ← Back to Cases
//         </button>
//       </div>
//     </div>
//   );

//   const p       = caseData?.fakeProbability || 0;
//   const probPct = Math.round(p * 100);
//   const pcolor  = p >= 0.7 ? 'var(--danger)' : p >= 0.4 ? 'var(--warning)' : 'var(--success)';
//   const pcls    = p >= 0.7 ? 'danger' : p >= 0.4 ? 'warning' : 'success';

//   const scol = {
//     'OPEN': 'var(--warning)', 'CONFIRMED_FAKE': 'var(--danger)',
//     'GENUINE': 'var(--success)', 'MONITORING': 'var(--info)',
//   }[caseData?.caseStatus] || 'var(--text-secondary)';

//   return (
//     <div className="page-content">

//       {/* Breadcrumb */}
//       <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', fontSize: '13px', color: 'var(--text-muted)' }} className="fade-up">
//         <button onClick={() => navigate('/cases')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: '500', transition: 'color 0.15s' }}
//           onMouseEnter={e => e.target.style.color='var(--gold-400)'} onMouseLeave={e => e.target.style.color='var(--text-secondary)'}
//         >Case Files</button>
//         <span>/</span>
//         <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{caseData?.caseId}</span>
//       </div>

//       {/* Page header */}
//       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }} className="fade-up">
//         <div>
//           <h1 className="page-hd-title">Case Detail</h1>
//           <p className="page-hd-sub">@{caseData?.username} · {caseData?.caseId}</p>
//         </div>
//         <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
//           <div style={{
//             padding: '8px 16px', background: 'var(--bg-card)',
//             border: `1px solid ${scol}33`, borderRadius: 'var(--radius-md)',
//             display: 'flex', alignItems: 'center', gap: '8px',
//           }}>
//             <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: scol, boxShadow: `0 0 8px ${scol}` }}/>
//             <span style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '700', color: scol }}>
//               {caseData?.caseStatus}
//             </span>
//           </div>
//         </div>
//       </div>

//       {/* Alert toast */}
//       {alert && (
//         <div className={`alert alert-${alert.type} fade-up`} style={{ marginBottom: '20px' }}>
//           {alert.type === 'success' ? '✓' : alert.type === 'warning' ? '⚠' : '✗'} {alert.msg}
//         </div>
//       )}

//       <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

//         {/* Left: Case info */}
//         <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

//           {/* Risk overview */}
//           <div className={`verdict-card ${pcls === 'danger' ? 'fake' : pcls === 'warning' ? 'suspicious' : 'real'} fade-up-1`}>
//             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
//               <div>
//                 <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', marginBottom: '4px' }}>THREAT ASSESSMENT</div>
//                 <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: '800', color: pcolor, lineHeight: 1 }}>{probPct}%</div>
//                 <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>Fake probability</div>
//               </div>
//               <div style={{ textAlign: 'right' }}>
//                 <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '4px' }}>RISK SCORE</div>
//                 <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: '800', color: pcolor, lineHeight: 1 }}>{caseData?.riskScore || probPct}</div>
//                 <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>out of 100</div>
//               </div>
//             </div>
//             <div className="prog-bar" style={{ height: '6px' }}>
//               <div className={`prog-fill ${pcls}`} style={{ width: `${probPct}%` }}/>
//             </div>
//           </div>

//           {/* Case details */}
//           <div className="glass-card fade-up-2">
//             <div className="card-header">
//               <div className="card-title">
//                 <div className="card-title-icon">☰</div>
//                 Case Information
//               </div>
//             </div>
//             <div className="card-body">
//               {[
//                 { label: 'Case ID',      val: caseData?.caseId },
//                 { label: 'Username',     val: `@${caseData?.username}` },
//                 { label: 'Priority',     val: caseData?.priority || '—' },
//                 { label: 'Officer',      val: caseData?.officerId || 'AUTO_SYSTEM' },
//                 { label: 'Created',      val: caseData?.createdAt ? new Date(caseData.createdAt).toLocaleString() : '—' },
//                 { label: 'Last Updated', val: caseData?.updatedAt ? new Date(caseData.updatedAt).toLocaleString() : '—' },
//               ].map(d => (
//                 <div key={d.label} className="data-row">
//                   <span className="data-key">{d.label}</span>
//                   <span className="data-val">{d.val}</span>
//                 </div>
//               ))}
//             </div>
//           </div>

//           {/* Previous notes */}
//           {caseData?.investigatorNote && (
//             <div className="glass-card fade-up-3">
//               <div className="card-header">
//                 <div className="card-title">
//                   <div className="card-title-icon">📝</div>
//                   Investigation Notes
//                 </div>
//               </div>
//               <div className="card-body">
//                 <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.7' }}>
//                   {caseData.investigatorNote}
//                 </p>
//               </div>
//             </div>
//           )}
//         </div>

//         {/* Right: Actions */}
//         <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

//           {/* Update decision */}
//           <div className="glass-card fade-up-1">
//             <div className="card-header">
//               <div className="card-title">
//                 <div className="card-title-icon">✏</div>
//                 Update Decision
//               </div>
//             </div>
//             <div className="card-body">
//               <div className="form-group">
//                 <label className="form-label">Verdict</label>
//                 <select className="form-select" value={decision} onChange={e => setDecision(e.target.value)}>
//                   <option value="OPEN">Open — Under Review</option>
//                   <option value="CONFIRMED_FAKE">Confirmed Fake — Verified Threat</option>
//                   <option value="GENUINE">Genuine — Account is Real</option>
//                   <option value="MONITORING">Monitoring — Under Surveillance</option>
//                 </select>
//               </div>
//               <div className="form-group">
//                 <label className="form-label">Officer ID</label>
//                 <input className="form-input" placeholder="e.g. INV_001"
//                   value={officerId} onChange={e => setOfficerId(e.target.value)} />
//               </div>
//               <div className="form-group">
//                 <label className="form-label">Investigation Notes</label>
//                 <textarea className="form-textarea" placeholder="Add notes about this investigation..."
//                   value={note} onChange={e => setNote(e.target.value)} />
//               </div>
//               <button className="btn btn-gold btn-full" onClick={updateDecision} disabled={busy === 'update'}>
//                 {busy === 'update' ? <><span className="spinner"/> Saving...</> : 'Save Decision'}
//               </button>
//             </div>
//           </div>

//           {/* Blockchain section */}
//           <div className="glass-card fade-up-2">
//             <div className="card-header">
//               <div className="card-title">
//                 <div className="card-title-icon">⛓</div>
//                 Blockchain Evidence
//               </div>
//               {caseData?.blockchainVerified && (
//                 <span className="badge badge-success">✓ Verified</span>
//               )}
//             </div>
//             <div className="card-body">
//               {caseData?.blockchainVerified ? (
//                 <>
//                   <div className="alert alert-success" style={{ marginBottom: '16px' }}>
//                     ✓ Report is anchored to blockchain and tamper-proof
//                   </div>

//                   <div className="form-group">
//                     <label className="form-label">SHA-256 Report Hash</label>
//                     <div className="hash-block">{caseData.reportHash}</div>
//                   </div>

//                   <div className="form-group">
//                     <label className="form-label">Transaction Hash</label>
//                     <div className="hash-block" style={{ color: 'var(--gold-400)' }}>{caseData.txHash}</div>
//                   </div>

//                   <button className="btn btn-outline btn-full" onClick={checkIntegrity} disabled={busy === 'integrity'}>
//                     {busy === 'integrity' ? <><span className="spinner"/> Verifying...</> : '🔍 Verify Integrity'}
//                   </button>

//                   {integrity && (
//                     <div className={`alert alert-${integrity.authentic ? 'success' : 'danger'} fade-up`} style={{ marginTop: '12px' }}>
//                       {integrity.authentic
//                         ? '✓ Integrity confirmed — report has not been tampered'
//                         : '✗ Integrity violation — report has been modified!'
//                       }
//                     </div>
//                   )}
//                 </>
//               ) : (
//                 <>
//                   <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.7', marginBottom: '18px' }}>
//                     Anchoring creates a SHA-256 fingerprint of this report and stores it on the blockchain,
//                     making it immutable and legally verifiable.
//                   </p>
//                   <div className="form-group">
//                     <label className="form-label">Officer ID (required)</label>
//                     <input className="form-input" placeholder="e.g. INV_001"
//                       value={officerId} onChange={e => setOfficerId(e.target.value)} />
//                   </div>
//                   <button className="btn btn-gold btn-full" onClick={anchor} disabled={busy === 'anchor'}>
//                     {busy === 'anchor' ? <><span className="spinner"/> Anchoring to blockchain...</> : '⛓ Anchor to Blockchain'}
//                   </button>
//                 </>
//               )}
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const API = 'http://localhost:8080';

export default function CaseDetail({ user }) {
  const { caseId }  = useParams();
  const navigate    = useNavigate();
  const role        = user?.role || '';

  // ── Permissions ──
  const canUpdateDecision = ['ADMIN', 'INVESTIGATOR'].includes(role);
  const canAnchorBlockchain = ['ADMIN', 'INVESTIGATOR'].includes(role);
  const canCheckIntegrity   = ['ADMIN', 'INVESTIGATOR', 'ANALYST'].includes(role);

  const [caseData,  setCaseData]  = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [decision,  setDecision]  = useState('');
  const [note,      setNote]      = useState('');
  const [officerId, setOfficerId] = useState('');
  const [alert,     setAlert]     = useState(null);
  const [integrity, setIntegrity] = useState(null);
  const [busy,      setBusy]      = useState('');

  const fetchCase = async () => {
    try {
      const r = await fetch(`${API}/api/cases/${caseId}`);
      if (!r.ok) throw new Error();
      const d = await r.json();
      setCaseData(d);
      setDecision(d.caseStatus || 'OPEN');
      setNote(d.investigatorNote || '');
    } catch { setError('Case not found'); }
    setLoading(false);
  };

  useEffect(() => { fetchCase(); }, [caseId]);

  const toast = (msg, type = 'success') => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 4000);
  };

  const updateDecision = async () => {
    if (!canUpdateDecision) return toast('Access denied — Investigators and Admins only', 'danger');
    setBusy('update');
    try {
      const r = await fetch(`${API}/api/cases/${caseId}/decision`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, note }),
      });
      if (!r.ok) throw new Error();
      const updated = await r.json();
      setCaseData(updated);
      toast('Decision updated successfully');
    } catch { toast('Update failed — check server connection', 'danger'); }
    setBusy('');
  };

  const anchor = async () => {
    if (!canAnchorBlockchain) return toast('Access denied — Investigators and Admins only', 'danger');
    if (!officerId) return toast('Enter Officer ID to anchor', 'warning');
    setBusy('anchor');
    try {
      const r = await fetch(`${API}/api/cases/${caseId}/verify`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ officerId }),
      });
      if (!r.ok) throw new Error();
      setCaseData(await r.json());
      toast('Report anchored to blockchain successfully');
    } catch { toast('Anchor failed', 'danger'); }
    setBusy('');
  };

  const checkIntegrity = async () => {
    if (!canCheckIntegrity) return toast('Access denied', 'danger');
    setBusy('integrity');
    try {
      const r = await fetch(`${API}/api/cases/${caseId}/integrity`);
      setIntegrity(await r.json());
    } catch { toast('Integrity check failed', 'danger'); }
    setBusy('');
  };

  if (loading) return (
    <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
        <span className="spinner" style={{ width: '32px', height: '32px', display: 'block', margin: '0 auto 16px' }} />
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>Loading case data...</div>
      </div>
    </div>
  );

  if (error) return (
    <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', opacity: 0.2, marginBottom: '16px' }}>☰</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--text-secondary)', marginBottom: '20px' }}>{error}</div>
        <button className="btn btn-ghost" onClick={() => navigate('/cases')}>← Back to Cases</button>
      </div>
    </div>
  );

  const p       = caseData?.fakeProbability || 0;
  const probPct = Math.round(p * 100);
  const pcolor  = p >= 0.7 ? 'var(--danger)' : p >= 0.4 ? 'var(--warning)' : 'var(--success)';
  const pcls    = p >= 0.7 ? 'danger'        : p >= 0.4 ? 'warning'        : 'success';
  const scol    = { 'OPEN':'var(--warning)', 'CONFIRMED_FAKE':'var(--danger)', 'GENUINE':'var(--success)', 'MONITORING':'var(--info)' }[caseData?.caseStatus] || 'var(--text-secondary)';

  return (
    <div className="page-content">

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', fontSize: '13px', color: 'var(--text-muted)' }} className="fade-up">
        <button onClick={() => navigate('/cases')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: '500', transition: 'color 0.15s' }}
          onMouseEnter={e => e.target.style.color = 'var(--gold-400)'}
          onMouseLeave={e => e.target.style.color = 'var(--text-secondary)'}
        >Case Files</button>
        <span>/</span>
        <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{caseData?.caseId}</span>
      </div>

      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }} className="fade-up">
        <div>
          <h1 className="page-hd-title">Case Detail</h1>
          <p className="page-hd-sub">@{caseData?.username} · {caseData?.caseId}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Role badge */}
          <div style={{ padding: '6px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
            <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Viewing as </span>
            <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: role === 'ADMIN' ? 'var(--danger)' : role === 'INVESTIGATOR' ? 'var(--gold-400)' : 'var(--info)', fontWeight: '700' }}>{role}</span>
          </div>
          <div style={{ padding: '8px 16px', background: 'var(--bg-card)', border: `1px solid ${scol}33`, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: scol, boxShadow: `0 0 8px ${scol}` }} />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '700', color: scol }}>{caseData?.caseStatus}</span>
          </div>
        </div>
      </div>

      {/* Alert toast */}
      {alert && (
        <div className={`alert alert-${alert.type} fade-up`} style={{ marginBottom: '20px' }}>
          {alert.type === 'success' ? '✓' : alert.type === 'warning' ? '⚠' : '✗'} {alert.msg}
        </div>
      )}

      {/* Access info for Analyst */}
      {role === 'ANALYST' && (
        <div className="alert alert-info fade-up" style={{ marginBottom: '20px' }}>
          ℹ Analyst role — View and Integrity Check only. Contact an Investigator to update decisions or anchor to blockchain.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

        {/* LEFT: Case info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Risk overview */}
          <div className={`verdict-card ${pcls === 'danger' ? 'fake' : pcls === 'warning' ? 'suspicious' : 'real'} fade-up-1`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', marginBottom: '4px' }}>THREAT ASSESSMENT</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: '800', color: pcolor, lineHeight: 1 }}>{probPct}%</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>Fake probability</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '4px' }}>RISK SCORE</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: '800', color: pcolor, lineHeight: 1 }}>{caseData?.riskScore || probPct}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>out of 100</div>
              </div>
            </div>
            <div className="prog-bar" style={{ height: '6px' }}>
              <div className={`prog-fill ${pcls}`} style={{ width: `${probPct}%` }} />
            </div>
          </div>

          {/* Case info */}
          <div className="glass-card fade-up-2">
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">☰</div>Case Information</div>
            </div>
            <div className="card-body">
              {[
                { label: 'Case ID',      val: caseData?.caseId },
                { label: 'Username',     val: `@${caseData?.username}` },
                { label: 'Priority',     val: caseData?.priority || '—' },
                { label: 'Officer',      val: caseData?.officerId || 'AUTO_SYSTEM' },
                { label: 'Created',      val: caseData?.createdAt ? new Date(caseData.createdAt).toLocaleString() : '—' },
                { label: 'Last Updated', val: caseData?.updatedAt ? new Date(caseData.updatedAt).toLocaleString() : '—' },
              ].map(d => (
                <div key={d.label} className="data-row">
                  <span className="data-key">{d.label}</span>
                  <span className="data-val">{d.val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Previous notes */}
          {caseData?.investigatorNote && (
            <div className="glass-card fade-up-3">
              <div className="card-header">
                <div className="card-title"><div className="card-title-icon">📝</div>Investigation Notes</div>
              </div>
              <div className="card-body">
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.7' }}>{caseData.investigatorNote}</p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Update Decision — ADMIN + INVESTIGATOR only */}
          <div className="glass-card fade-up-1">
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">✏</div>Update Decision</div>
              {!canUpdateDecision && (
                <span className="badge badge-neutral">🔒 {role} — View Only</span>
              )}
            </div>
            <div className="card-body">
              {canUpdateDecision ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Verdict</label>
                    <select className="form-select" value={decision} onChange={e => setDecision(e.target.value)}>
                      <option value="OPEN">Open — Under Review</option>
                      <option value="CONFIRMED_FAKE">Confirmed Fake — Verified Threat</option>
                      <option value="GENUINE">Genuine — Account is Real</option>
                      <option value="MONITORING">Monitoring — Under Surveillance</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Officer ID</label>
                    <input className="form-input" placeholder="e.g. INV_001"
                      value={officerId} onChange={e => setOfficerId(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Investigation Notes</label>
                    <textarea className="form-textarea" placeholder="Add investigation notes..."
                      value={note} onChange={e => setNote(e.target.value)} />
                  </div>
                  <button className="btn btn-gold btn-full" onClick={updateDecision} disabled={busy === 'update'}>
                    {busy === 'update' ? <><span className="spinner" /> Saving...</> : '💾 Save Decision'}
                  </button>
                </>
              ) : (
                <div style={{ padding: '20px', textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', opacity: 0.3, marginBottom: '12px' }}>🔒</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Analyst</strong> role can view cases but cannot update decisions.
                    <br />Contact an <strong style={{ color: 'var(--gold-400)' }}>Investigator</strong> or <strong style={{ color: 'var(--danger)' }}>Admin</strong> to update.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Blockchain — ADMIN + INVESTIGATOR anchor, all can check integrity */}
          <div className="glass-card fade-up-2">
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">⛓</div>Blockchain Evidence</div>
              {caseData?.blockchainVerified && <span className="badge badge-success">✓ Verified</span>}
            </div>
            <div className="card-body">
              {caseData?.blockchainVerified ? (
                <>
                  <div className="alert alert-success" style={{ marginBottom: '16px' }}>
                    ✓ Report is anchored to blockchain and tamper-proof
                  </div>
                  <div className="form-group">
                    <label className="form-label">SHA-256 Report Hash</label>
                    <div className="hash-block">{caseData.reportHash}</div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction Hash</label>
                    <div className="hash-block" style={{ color: 'var(--gold-400)' }}>{caseData.txHash}</div>
                  </div>

                  {/* All roles can check integrity */}
                  {canCheckIntegrity && (
                    <>
                      <button className="btn btn-outline btn-full" onClick={checkIntegrity} disabled={busy === 'integrity'}>
                        {busy === 'integrity' ? <><span className="spinner" /> Verifying...</> : '🔍 Verify Integrity'}
                      </button>
                      {integrity && (
                        <div className={`alert alert-${integrity.authentic ? 'success' : 'danger'} fade-up`} style={{ marginTop: '12px' }}>
                          {integrity.authentic ? '✓ Integrity confirmed — report has not been tampered' : '✗ Integrity violation — report has been modified!'}
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.7', marginBottom: '18px' }}>
                    Anchoring creates a SHA-256 fingerprint stored on the blockchain — making this report legally verifiable and tamper-proof.
                  </p>

                  {canAnchorBlockchain ? (
                    <>
                      <div className="form-group">
                        <label className="form-label">Officer ID (required)</label>
                        <input className="form-input" placeholder="e.g. INV_001"
                          value={officerId} onChange={e => setOfficerId(e.target.value)} />
                      </div>
                      <button className="btn btn-gold btn-full" onClick={anchor} disabled={busy === 'anchor'}>
                        {busy === 'anchor' ? <><span className="spinner" /> Anchoring...</> : '⛓ Anchor to Blockchain'}
                      </button>
                    </>
                  ) : (
                    <div style={{ padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                      <div style={{ fontSize: '24px', opacity: 0.3, marginBottom: '8px' }}>🔒</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Only <strong style={{ color: 'var(--gold-400)' }}>Investigators</strong> and <strong style={{ color: 'var(--danger)' }}>Admins</strong> can anchor reports to blockchain.
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
