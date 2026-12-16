import { NavLink } from 'react-router-dom';
import { IconGrid, IconLink, IconStar, IconTag } from './Icons.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', Icon: IconGrid, end: true },
  { to: '/bookmarks', label: 'All Bookmarks', Icon: IconLink },
  { to: '/favorites', label: 'Favorites', Icon: IconStar },
  { to: '/categories', label: 'Categories', Icon: IconTag },
];

export default function Sidebar({ open, onClose }) {
  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="brand">
        <span className="brand-badge">
          <IconLink width={18} height={18} />
        </span>
        <div>
          <p className="brand-name">LinkVault</p>
          <p className="brand-tagline">Bookmark manager</p>
        </div>
      </div>

      <nav className="nav" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            onClick={onClose}
          >
            <Icon width={17} height={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p>
          Built with the MERN stack
          <br />
          MongoDB · Express · React · Node
        </p>
      </div>
    </aside>
  );
}
