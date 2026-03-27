// import React, { useState } from 'react';
// import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// import './App.css';
// import Login         from './pages/Login';
// import Navbar        from './pages/Navbar';
// import Dashboard     from './pages/Dashboard';
// import AnalyzeAccount from './pages/AnalyzeAccount';
// import CaseList      from './pages/CaseList';
// import CaseDetail    from './pages/CaseDetail';

// export default function App() {
//   const [user, setUser] = useState(
//     JSON.parse(localStorage.getItem('fs_user') || 'null')
//   );

//   const login  = u => { setUser(u); localStorage.setItem('fs_user', JSON.stringify(u)); };
//   const logout = ()  => { setUser(null); localStorage.removeItem('fs_user'); };

//   if (!user) return <Login onLogin={login} />;

//   return (
//     <Router>
//       <div className="app-shell">
//         <Navbar user={user} onLogout={logout} />
//         <Routes>
//           <Route path="/"               element={<Dashboard user={user} />} />
//           <Route path="/analyze"        element={<AnalyzeAccount user={user} />} />
//           <Route path="/cases"          element={<CaseList />} />
//           <Route path="/cases/:caseId"  element={<CaseDetail />} />
//           <Route path="*"               element={<Navigate to="/" />} />
//         </Routes>
//       </div>
//     </Router>
//   );
// }


import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Login          from './pages/Login';
import Navbar         from './pages/Navbar';
import Dashboard      from './pages/Dashboard';
import AnalyzeAccount from './pages/AnalyzeAccount';
import CaseList       from './pages/CaseList';
import CaseDetail     from './pages/CaseDetail';

// ── Role-based route guard ──
function ProtectedRoute({ user, allowedRoles, children }) {
  if (!user) return <Navigate to="/" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', opacity: 0.3, marginBottom: '16px' }}>🔒</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Access Denied
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
            Your role (<strong style={{ color: 'var(--gold-400)' }}>{user.role}</strong>) does not have permission to view this page.
          </div>
        </div>
      </div>
    );
  }
  return children;
}

export default function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('fs_user') || 'null')
  );

  const login  = u => { setUser(u); localStorage.setItem('fs_user', JSON.stringify(u)); };
  const logout = ()  => { setUser(null); localStorage.removeItem('fs_user'); };

  if (!user) return <Login onLogin={login} />;

  return (
    <Router>
      <div className="app-shell">
        <Navbar user={user} onLogout={logout} />
        <Routes>

          {/* Dashboard — all roles */}
          <Route path="/" element={
            <ProtectedRoute user={user} allowedRoles={['ADMIN','INVESTIGATOR','ANALYST']}>
              <Dashboard user={user} />
            </ProtectedRoute>
          } />

          {/* Scan Account — all roles */}
          <Route path="/analyze" element={
            <ProtectedRoute user={user} allowedRoles={['ADMIN','INVESTIGATOR','ANALYST']}>
              <AnalyzeAccount user={user} />
            </ProtectedRoute>
          } />

          {/* Case Files — all roles (but different permissions inside) */}
          <Route path="/cases" element={
            <ProtectedRoute user={user} allowedRoles={['ADMIN','INVESTIGATOR','ANALYST']}>
              <CaseList user={user} />
            </ProtectedRoute>
          } />

          {/* Case Detail — all roles (but different actions inside) */}
          <Route path="/cases/:caseId" element={
            <ProtectedRoute user={user} allowedRoles={['ADMIN','INVESTIGATOR','ANALYST']}>
              <CaseDetail user={user} />
            </ProtectedRoute>
          } />

          {/* Settings — ADMIN only */}
          <Route path="/settings" element={
            <ProtectedRoute user={user} allowedRoles={['ADMIN']}>
              <AdminSettings user={user} />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

// ── Admin Settings Page ──
function AdminSettings({ user }) {
  return (
    <div className="page-content">
      <div className="page-hd fade-up">
        <h1 className="page-hd-title">System Settings</h1>
        <p className="page-hd-sub">Admin-only system configuration</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

        {/* Role permissions table */}
        <div className="glass-card fade-up-1">
          <div className="card-header">
            <div className="card-title"><div className="card-title-icon">🔐</div>Role Permissions</div>
          </div>
          <div className="card-body">
            {[
              {
                role     : 'ADMIN',
                color    : 'var(--danger)',
                features : [
                  '✅ View Dashboard',
                  '✅ Scan Accounts',
                  '✅ View All Cases',
                  '✅ Update Case Decision',
                  '✅ Anchor to Blockchain',
                  '✅ Verify Integrity',
                  '✅ Access Settings',
                ],
              },
              {
                role     : 'INVESTIGATOR',
                color    : 'var(--gold-400)',
                features : [
                  '✅ View Dashboard',
                  '✅ Scan Accounts',
                  '✅ View Cases',
                  '✅ Update Case Decision',
                  '✅ Anchor to Blockchain',
                  '✅ Verify Integrity',
                  '❌ Settings (Admin only)',
                ],
              },
              {
                role     : 'ANALYST',
                color    : 'var(--info)',
                features : [
                  '✅ View Dashboard',
                  '✅ Scan Accounts',
                  '✅ View Cases',
                  '❌ Update Decision',
                  '❌ Anchor to Blockchain',
                  '✅ Verify Integrity',
                  '❌ Settings (Admin only)',
                ],
              },
            ].map(r => (
              <div key={r.role} style={{ marginBottom: '24px', padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: `1px solid ${r.color}22` }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: '700', color: r.color, marginBottom: '12px' }}>
                  {r.role}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {r.features.map((f, i) => (
                    <div key={i} style={{ fontSize: '12px', color: f.startsWith('✅') ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="glass-card fade-up-2">
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">👤</div>User Accounts</div>
            </div>
            <div className="card-body">
              {[
                { username: 'admin',        password: 'admin123',   role: 'ADMIN',        color: 'var(--danger)'   },
                { username: 'investigator', password: 'invest123',  role: 'INVESTIGATOR', color: 'var(--gold-400)' },
                { username: 'analyst',      password: 'analyst123', role: 'ANALYST',      color: 'var(--info)'     },
              ].map(u => (
                <div key={u.username} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{u.username}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Password: {u.password}</div>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: '700', color: u.color, padding: '3px 10px', background: `${u.color}15`, borderRadius: '99px', border: `1px solid ${u.color}33` }}>
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card fade-up-3">
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">🤖</div>ML Model Status</div>
            </div>
            <div className="card-body">
              {[
                { label: 'Model',     val: '5-Model Ensemble',  color: 'var(--success)'  },
                { label: 'Accuracy',  val: '97.74%',            color: 'var(--success)'  },
                { label: 'F1 Score',  val: '98.36%',            color: 'var(--success)'  },
                { label: 'Features',  val: '18 signals',        color: 'var(--info)'     },
                { label: 'Dataset',   val: 'LIMFADD 15,000',    color: 'var(--info)'     },
                { label: 'ML Port',   val: 'localhost:8000',    color: 'var(--gold-400)' },
                { label: 'API Port',  val: 'localhost:8080',    color: 'var(--gold-400)' },
              ].map(m => (
                <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{m.label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: m.color, fontWeight: '500' }}>{m.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
