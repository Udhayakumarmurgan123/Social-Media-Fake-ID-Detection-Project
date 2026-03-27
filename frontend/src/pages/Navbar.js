import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const links = [
    { path: '/',        icon: '⊞', label: 'Dashboard'    },
    { path: '/analyze', icon: '⊕', label: 'Scan Account' },
    { path: '/cases',   icon: '☰', label: 'Case Files'   },
  ];

  return (
    <header className="topbar">
      <div
        className="topbar-brand"
        onClick={() => navigate('/')}
        style={{ cursor: 'pointer' }}
      >
        <div className="brand-icon">🛡</div>
        <div>
          <div className="brand-name">
            Fake<span>Shield</span>
          </div>
        </div>
      </div>

      <nav className="topbar-nav">
        {links.map(l => (
          <button
            key={l.path}
            className={`nav-item ${pathname === l.path ? 'active' : ''}`}
            onClick={() => navigate(l.path)}
          >
            <span className="nav-icon">{l.icon}</span>
            {l.label}
          </button>
        ))}
      </nav>

      <div className="topbar-right">
        <div className="user-pill">
          <div className="user-avatar">
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <div>
            <div className="user-name">{user?.username}</div>
            <div className="user-role">{user?.role}</div>
          </div>
        </div>
        <button className="btn-logout" onClick={onLogout}>
          ⏻ Sign out
        </button>
      </div>
    </header>
  );
}