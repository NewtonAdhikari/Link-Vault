import { IconEdit, IconExternal, IconStar, IconTrash } from './Icons.jsx';

const getHost = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

export default function BookmarkCard({ bookmark, onEdit, onDelete, onToggleFavorite }) {
  return (
    <article className="card bookmark-card">
      <div className="bookmark-head">
        <span className="avatar">{bookmark.title.charAt(0).toUpperCase()}</span>
        <div className="bookmark-titles">
          <h3 className="bookmark-title" title={bookmark.title}>
            {bookmark.title}
          </h3>
          <p className="bookmark-host">{getHost(bookmark.url)}</p>
        </div>
        <button
          className={`fav-btn${bookmark.isFavorite ? ' active' : ''}`}
          onClick={() => onToggleFavorite(bookmark)}
          aria-label={bookmark.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          title={bookmark.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <IconStar filled={bookmark.isFavorite} width={18} height={18} />
        </button>
      </div>

      {bookmark.description ? <p className="bookmark-desc">{bookmark.description}</p> : null}

      <div className="bookmark-meta">
        <span className="chip">{bookmark.category || 'General'}</span>
        {bookmark.tags.map((tag) => (
          <span key={tag} className="chip chip-tag">
            #{tag}
          </span>
        ))}
      </div>

      <div className="bookmark-actions">
        {/* target="_blank" + rel="noopener noreferrer" keeps the tab safe */}
        <a
          className="btn btn-primary btn-sm"
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconExternal width={14} height={14} /> Visit
        </a>
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(bookmark)}>
          <IconEdit width={14} height={14} /> Edit
        </button>
        <button className="btn btn-ghost-danger btn-sm" onClick={() => onDelete(bookmark)}>
          <IconTrash width={14} height={14} /> Delete
        </button>
      </div>

      <p className="bookmark-date">
        Added {new Date(bookmark.createdAt).toLocaleDateString()}
        {bookmark.updatedAt !== bookmark.createdAt
          ? ` · updated ${new Date(bookmark.updatedAt).toLocaleDateString()}`
          : ''}
      </p>
    </article>
  );
}
