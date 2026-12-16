import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { IconLink, IconMenu } from './Icons.jsx';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="layout">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && (
        <button
          className="backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="main">
        {/* Shown only on small screens; desktop uses the fixed sidebar */}
        <header className="topbar">
          <button
            className="icon-btn menu-toggle"
            aria-label="Open navigation"
            onClick={() => setMenuOpen(true)}
          >
            <IconMenu width={20} height={20} />
          </button>
          <span className="topbar-title">
            <IconLink width={18} height={18} /> LinkVault
          </span>
        </header>

        <Outlet />
      </div>
    </div>
  );
}
