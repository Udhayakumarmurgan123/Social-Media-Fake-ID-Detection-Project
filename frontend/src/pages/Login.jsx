import React, { useState } from 'react';

const USERS = [
  { username: 'admin',        password: 'admin123',   role: 'ADMIN',        label: 'Administrator' },
  { username: 'investigator', password: 'invest123',  role: 'INVESTIGATOR', label: 'Field Investigator' },
  { username: 'analyst',      password: 'analyst123', role: 'ANALYST',      label: 'Intelligence Analyst' },
];

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    await new Promise(r => setTimeout(r, 700));
    const u = USERS.find(u => u.username === username && u.password === password);
    if (u) { onLogin(u); }
    else   { setError('Invalid credentials. Please try again.'); }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-root)',
      display: 'flex',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Gradient orbs */}
      {[
        { top: '-20%',  left: '-10%', size: '70vw',  color: 'rgba(245,166,35,0.04)' },
        { top: '50%',   right: '-15%', size: '60vw', color: 'rgba(77,166,255,0.03)' },
        { bottom: '-20%', left: '20%', size: '50vw', color: 'rgba(245,166,35,0.03)' },
      ].map((o, i) => (
        <div key={i} style={{
          position: 'absolute', borderRadius: '50%',
          width: o.size, height: o.size,
          background: `radial-gradient(circle, ${o.color}, transparent 65%)`,
          top: o.top, left: o.left, right: o.right, bottom: o.bottom,
          pointerEvents: 'none',
        }}/>
      ))}

      {/* Left panel */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '60px', borderRight: '1px solid var(--border)',
        position: 'relative', zIndex: 1,
      }}>
        <div style={{ maxWidth: '440px', width: '100%' }}>

          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '52px' }}>
            <div style={{
              width: '44px', height: '44px',
              background: 'linear-gradient(135deg, var(--gold-500), #e07b00)',
              borderRadius: '12px', display: 'grid', placeItems: 'center', fontSize: '22px',
              boxShadow: 'var(--gold-glow)',
            }}>🛡</div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)' }}>
                Fake<span style={{ color: 'var(--gold-400)' }}>Shield</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>
                INTELLIGENCE PLATFORM
              </div>
            </div>
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.5px' }}>
            Sign in to continue
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '36px' }}>
            Access the FakeShield investigation portal
          </p>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: '20px' }}>
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                className="form-input"
                placeholder="Enter your username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-gold btn-full btn-lg" disabled={loading}>
              {loading ? <><span className="spinner"/>&nbsp;Authenticating...</> : 'Sign In →'}
            </button>
          </form>

          {/* Quick access */}
          <div style={{ marginTop: '32px' }}>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', fontWeight: '500' }}>
              Demo accounts
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {USERS.map(u => (
                <button
                  key={u.username}
                  onClick={() => { setUsername(u.username); setPassword(u.password); }}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 14px',
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', transition: 'all 0.18s',
                    width: '100%',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(245,166,35,0.3)'; e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold-500),#e07b00)', display: 'grid', placeItems: 'center', fontSize: '12px', fontWeight: '700', color: '#000', flexShrink: 0 }}>
                      {u.username[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', textAlign: 'left' }}>{u.username}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{u.label}</div>
                    </div>
                  </div>
                  <span className="badge badge-gold">{u.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — feature showcase */}
      <div style={{
        width: '45%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '60px', position: 'relative', zIndex: 1,
      }}>
        <div style={{ maxWidth: '380px', width: '100%' }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--gold-400)',
            letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '20px',
          }}>
            Platform Features
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '12px', lineHeight: '1.25', letterSpacing: '-0.3px' }}>
            AI-powered fake account detection
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '36px', lineHeight: '1.7' }}>
            98.36% accuracy ML model with blockchain-secured investigation records for law enforcement agencies.
          </p>

          {[
            { icon: '🤖', title: 'Ensemble ML Model',    sub: 'Random Forest + XGBoost + Logistic Regression voting' },
            { icon: '⛓',  title: 'Blockchain Evidence',  sub: 'SHA-256 tamper-proof report anchoring' },
            { icon: '📊', title: '15 Feature Analysis',  sub: 'Behavioral patterns across 10+ signals' },
            { icon: '🔐', title: 'Role-Based Access',    sub: 'Admin, Investigator, and Analyst roles' },
          ].map(f => (
            <div key={f.title} style={{
              display: 'flex', alignItems: 'flex-start', gap: '14px',
              padding: '16px', marginBottom: '10px',
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
            }}>
              <div style={{ width: '36px', height: '36px', background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.2)', borderRadius: 'var(--radius-sm)', display: 'grid', placeItems: 'center', fontSize: '16px', flexShrink: 0 }}>
                {f.icon}
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '2px' }}>{f.title}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{f.sub}</div>
              </div>
            </div>
          ))}

          {/* Accuracy badge */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginTop: '20px', padding: '16px 20px',
            background: 'rgba(245,166,35,0.06)',
            border: '1px solid rgba(245,166,35,0.15)',
            borderRadius: 'var(--radius-md)',
          }}>
            {[
              { label: 'Accuracy', val: '97.56%' },
              { label: 'F1 Score', val: '98.36%' },
              { label: 'AUC',      val: '99.82%' },
            ].map(m => (
              <div key={m.label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: '800', color: 'var(--gold-400)' }}>{m.val}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
