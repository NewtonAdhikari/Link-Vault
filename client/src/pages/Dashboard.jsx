import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import StatCard from '../components/StatCard.jsx';
import { IconLink, IconPlus, IconStar, IconTag } from '../components/Icons.jsx';
import { getBookmarkStats } from '../services/bookmarkService.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const loadStats = useCallback(() => {
    setError('');
    getBookmarkStats()
      .then((result) => setStats(result.data))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (error) {
    return (
      <section className="page">
        <EmptyState icon="⚠️" title="Could not load the dashboard" text={error}>
          <button className="btn btn-ghost" onClick={loadStats}>
            Try again
          </button>
        </EmptyState>
      </section>
    );
  }

  if (!stats) {
    return (
      <section className="page">
        <Loader label="Loading dashboard…" />
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Your saved links at a glance — totals update live from MongoDB.</p>
        </div>
        <Link to="/bookmarks?add=1" className="btn btn-primary">
          <IconPlus width={16} height={16} /> Add bookmark
        </Link>
      </header>

      <div className="stats-grid">
        <StatCard
          label="Total bookmarks"
          value={stats.totalBookmarks}
          icon={<IconLink width={18} height={18} />}
          tone="blue"
        />
        <StatCard
          label="Total favorites"
          value={stats.totalFavorites}
          icon={<IconStar width={18} height={18} filled />}
          tone="amber"
        />
        <StatCard
          label="Total categories"
          value={stats.totalCategories}
          icon={<IconTag width={18} height={18} />}
          tone="green"
        />
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recently added</h2>
          <Link to="/bookmarks" className="link-btn">
            View all →
          </Link>
        </div>

        {stats.recentBookmarks.length === 0 ? (
          <EmptyState
            icon="🚀"
            title="Nothing here yet"
            text="Add your first bookmark and it will appear on the dashboard."
          >
            <Link to="/bookmarks?add=1" className="btn btn-primary">
              <IconPlus width={16} height={16} /> Add bookmark
            </Link>
          </EmptyState>
        ) : (
          <ul className="recent-list">
            {stats.recentBookmarks.map((bookmark) => (
              <li key={bookmark._id} className="recent-item">
                <span className="avatar avatar-sm">{bookmark.title.charAt(0).toUpperCase()}</span>
                <div className="recent-info">
                  <a
                    href={bookmark.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="recent-title"
                  >
                    {bookmark.title}
                  </a>
                  <p className="recent-meta">
                    {bookmark.category || 'General'} · {new Date(bookmark.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {bookmark.isFavorite && (
                  <IconStar filled width={14} height={14} className="recent-fav" />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
