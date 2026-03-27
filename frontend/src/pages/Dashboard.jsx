import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:8080';

// ─────────────────────────────────────────────
// LOCAL VERDICT ENGINE
// Predicts based on ALL factors:
// followers, following, posts, mutual,
// bio, pic, link, threads, username pattern
// Used when ML returns UNKNOWN or as fallback
// ─────────────────────────────────────────────
function localVerdict(profile) {
  const followers = parseFloat(profile.followers)    || 0;
  const following = parseFloat(profile.following)    || 0;
  const posts     = parseFloat(profile.posts)        || 0;
  const mutual    = parseFloat(profile.mutualFriends)|| 0;
  const bio       = profile.hasBio         || 0;
  const pic       = profile.hasProfilePic  || 0;
  const link      = profile.hasExtLink     || 0;
  const threads   = profile.hasThreads     || 0;
  const username  = (profile.username || '').toLowerCase();

  let score = 0; // higher = more fake

  // ── Following / Followers ratio ──
  const ratio = following / (followers + 1);
  if      (ratio > 500)  score += 40;
  else if (ratio > 100)  score += 30;
  else if (ratio > 50)   score += 20;
  else if (ratio > 20)   score += 10;
  else if (ratio < 2)    score -= 10; // good sign

  // ── Posts ──
  if      (posts === 0)  score += 20;
  else if (posts < 5)    score += 10;
  else if (posts > 100)  score -= 15;
  else if (posts > 30)   score -= 8;

  // ── Followers count ──
  if      (followers < 10)   score += 15;
  else if (followers < 50)   score += 5;
  else if (followers > 1000) score -= 10;
  else if (followers > 500)  score -= 5;

  // ── Mutual friends ──
  if      (mutual === 0) score += 15;
  else if (mutual < 3)   score += 8;
  else if (mutual > 10)  score -= 15;
  else if (mutual > 5)   score -= 8;

  // ── Profile completeness ──
  const completeness = bio + pic + link + threads;
  if      (completeness === 0) score += 20;
  else if (completeness === 1) score += 10;
  else if (completeness >= 3)  score -= 15;
  else if (completeness === 2) score -= 5;

  // ── No profile picture ──
  if (pic === 0) score += 10;

  // ── External link + no bio + no posts = scam ──
  if (link === 1 && bio === 0 && posts < 5) score += 15;

  // ── Username pattern ──
  const botPatterns = [
    'bot','fake','spam','scam','follow','crypto',
    'official','real','verified','free','giveaway',
    'win','promo','deal','offer','click','earn',
  ];
  const hasNumber  = /\d{4,}/.test(username);
  const isRandom   = /[a-z]{2,4}\d{4,}/.test(username);
  const hasBotWord = botPatterns.some(p => username.includes(p));

  if (hasBotWord) score += 15;
  if (hasNumber)  score += 5;
  if (isRandom)   score += 8;

  // ── Compute probability ──
  const prob = Math.min(Math.max(score, 0), 100) / 100;

  if      (prob >= 0.65) return { status: 'FAKE',       riskLevel: 'HIGH',   prob: Math.min(prob, 0.98), accountType: hasBotWord ? 'Bot Account' : link && !bio ? 'Scam Account' : 'Fake Account' };
  else if (prob >= 0.40) return { status: 'SUSPICIOUS', riskLevel: 'MEDIUM', prob,                       accountType: 'Suspicious Account' };
  else                   return { status: 'REAL',        riskLevel: 'LOW',    prob: Math.max(prob, 0.02), accountType: 'Genuine Account' };
}

export default function Dashboard({ user }) {
  const navigate   = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [cases,    setCases]    = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([
          fetch(`${API}/api/profiles`).then(r => r.json()),
          fetch(`${API}/api/cases`).then(r => r.json()),
        ]);
        setProfiles(Array.isArray(p) ? p : []);
        setCases(Array.isArray(c)    ? c : []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  // ── Resolve display status (fix UNKNOWN) ──
  const resolveStatus = (p) => {
    if (p.status && p.status !== 'UNKNOWN') return p.status;
    return localVerdict(p).status;
  };

  const resolveRisk = (p) => {
    if (p.riskLevel && p.riskLevel !== 'UNKNOWN') return p.riskLevel;
    return localVerdict(p).riskLevel;
  };

  const resolveType = (p) => {
    if (p.accountType && p.accountType !== 'UNKNOWN' && p.accountType !== 'null') return p.accountType;
    return localVerdict(p).accountType;
  };

  const resolveProb = (p) => {
    if (p.fakeProbability && p.fakeProbability > 0) return p.fakeProbability;
    return localVerdict(p).prob;
  };

  // ── Stats ──
  const fakeCount = profiles.filter(p => resolveStatus(p) === 'FAKE').length;
  const suspCount = profiles.filter(p => resolveStatus(p) === 'SUSPICIOUS').length;
  const realCount = profiles.filter(p => resolveStatus(p) === 'REAL').length;
  const openCases = cases.filter(c => c.caseStatus === 'OPEN').length;
  const verified  = cases.filter(c => c.blockchainVerified).length;

  const recent = [...profiles]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 8);

  // ── Badge helpers ──
  const statusBadge = (p) => {
    const s = resolveStatus(p);
    if (s === 'FAKE')       return <span className="badge badge-danger">FAKE</span>;
    if (s === 'SUSPICIOUS') return <span className="badge badge-warning">SUSPICIOUS</span>;
    return <span className="badge badge-success">GENUINE</span>;
  };

  const riskBadge = (p) => {
    const r = resolveRisk(p);
    if (r === 'HIGH')   return <span className="badge badge-danger">HIGH</span>;
    if (r === 'MEDIUM') return <span className="badge badge-warning">MEDIUM</span>;
    return <span className="badge badge-success">LOW</span>;
  };

  const getProbColor = (prob) =>
    prob >= 0.7 ? 'var(--danger)' : prob >= 0.4 ? 'var(--warning)' : 'var(--success)';

  const getProbClass = (prob) =>
    prob >= 0.7 ? 'danger' : prob >= 0.4 ? 'warning' : 'success';

  return (
    <div className="page-content">

      {/* Header */}
      <div className="page-hd fade-up" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-hd-title">Intelligence Dashboard</h1>
          <p className="page-hd-sub">
            Welcome back, <strong>{user?.username}</strong> · {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--success)' }}>
            <span className="status-dot live" /> All systems operational
          </div>
          <button className="btn btn-gold btn-sm" onClick={() => navigate('/analyze')}>
            + New Scan
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid fade-up-1">
        {[
          { type: 'gold',   icon: '⊕', value: loading ? '—' : profiles.length, label: 'Total Scanned',   sub: 'All time profiles'   },
          { type: 'danger', icon: '⚠', value: loading ? '—' : fakeCount,        label: 'Fake Detected',   sub: 'Confirmed threats'   },
          { type: 'warn',   icon: '◈', value: loading ? '—' : suspCount,         label: 'Suspicious',      sub: 'Under review'        },
          { type: 'good',   icon: '✓', value: loading ? '—' : realCount,         label: 'Verified Genuine',sub: 'Cleared accounts'    },
          { type: 'info',   icon: '☰', value: loading ? '—' : openCases,         label: 'Open Cases',      sub: 'Awaiting action'     },
        ].map(k => (
          <div key={k.label} className={`kpi-card ${k.type}`}>
            <div className="kpi-header">
              <div className="kpi-icon">{k.icon}</div>
            </div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-trend">{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', marginBottom: '20px' }}>

        {/* Recent feed table */}
        <div className="glass-card fade-up-2">
          <div className="card-header">
            <div className="card-title">
              <div className="card-title-icon">📡</div>
              Recent Intelligence Feed
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/analyze')}>
              Scan Account →
            </button>
          </div>

          {loading ? (
            <div style={{ padding: '60px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', color: 'var(--text-muted)' }}>
              <span className="spinner" /> Loading...
            </div>
          ) : recent.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📡</div>
              <div className="empty-title">No scans yet</div>
              <div className="empty-sub">Start analyzing accounts to see data here</div>
              <button className="btn btn-gold" style={{ marginTop: '8px' }} onClick={() => navigate('/analyze')}>
                Scan First Account
              </button>
            </div>
          ) : (
            <table className="pro-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Platform</th>
                  <th>Account Type</th>
                  <th>Fake Probability</th>
                  <th>Status</th>
                  <th>Risk</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(p => {
                  const prob   = resolveProb(p);
                  const status = resolveStatus(p);
                  const type   = resolveType(p);
                  return (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: '500' }}>
                        @{p.username}
                      </td>
                      <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {p.platform || 'Instagram'}
                      </td>
                      <td>
                        <span style={{
                          fontSize: '12px', fontWeight: '600',
                          color: status === 'FAKE'       ? 'var(--danger)'
                               : status === 'SUSPICIOUS' ? 'var(--warning)'
                               : 'var(--success)',
                        }}>
                          {type}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '140px' }}>
                          <div className="prog-bar" style={{ flex: 1 }}>
                            <div
                              className={`prog-fill ${getProbClass(prob)}`}
                              style={{ width: `${Math.round(prob * 100)}%` }}
                            />
                          </div>
                          <span style={{
                            fontFamily: 'var(--font-mono)', fontSize: '12px',
                            color: getProbColor(prob), minWidth: '34px', fontWeight: '600',
                          }}>
                            {Math.round(prob * 100)}%
                          </span>
                        </div>
                      </td>
                      <td>{statusBadge(p)}</td>
                      <td>{riskBadge(p)}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                        {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Right sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Case summary */}
          <div className="glass-card fade-up-3">
            <div className="card-header">
              <div className="card-title">
                <div className="card-title-icon">☰</div>
                Case Summary
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/cases')}>
                View All
              </button>
            </div>
            <div className="card-body" style={{ paddingTop: '12px' }}>
              {[
                { label: 'Open',           count: cases.filter(c => c.caseStatus === 'OPEN').length,           color: 'var(--warning)' },
                { label: 'Confirmed Fake', count: cases.filter(c => c.caseStatus === 'CONFIRMED_FAKE').length, color: 'var(--danger)'  },
                { label: 'Genuine',        count: cases.filter(c => c.caseStatus === 'GENUINE').length,        color: 'var(--success)' },
                { label: 'Monitoring',     count: cases.filter(c => c.caseStatus === 'MONITORING').length,     color: 'var(--info)'    },
                { label: 'Blockchain ✓',   count: verified,                                                    color: 'var(--gold-400)'},
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: '600', color: item.color }}>
                    {loading ? '—' : item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Detection logic info */}
          <div className="glass-card fade-up-4">
            <div className="card-header">
              <div className="card-title">
                <div className="card-title-icon">🤖</div>
                Detection Signals
              </div>
            </div>
            <div className="card-body" style={{ paddingTop: '12px' }}>
              {[
                { label: 'Following Ratio', desc: 'High ratio = bot signal'    },
                { label: 'Post Activity',   desc: 'Zero posts = suspicious'    },
                { label: 'Mutual Friends',  desc: 'More mutual = genuine'      },
                { label: 'Profile Setup',   desc: 'Bio + pic + link = real'    },
                { label: 'Username Pattern',desc: 'Random chars = bot'         },
                { label: 'Follower Count',  desc: 'Very few = new/fake'        },
              ].map(s => (
                <div key={s.label} style={{ padding: '7px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>{s.label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>{s.desc}</div>
                </div>
              ))}

              <button className="btn btn-gold btn-full" style={{ marginTop: '16px' }} onClick={() => navigate('/analyze')}>
                Run New Analysis
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detection note */}
      <div style={{
        background: 'rgba(245,166,35,0.05)',
        border: '1px solid rgba(245,166,35,0.15)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        fontSize: '12px',
        color: 'var(--text-secondary)',
      }} className="fade-up">
        <span style={{ fontSize: '18px' }}>💡</span>
        <span>
          <strong style={{ color: 'var(--gold-400)' }}>Smart Detection:</strong> When ML service is offline,
          the system automatically uses a local rule-based engine analyzing
          following ratio, post activity, mutual friends, profile completeness,
          and username patterns to predict account type.
        </span>
      </div>

    </div>
  );
}
