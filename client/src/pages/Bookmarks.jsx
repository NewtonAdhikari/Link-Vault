import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BookmarkCard from '../components/BookmarkCard.jsx';
import BookmarkForm from '../components/BookmarkForm.jsx';
import CategoryFilter from '../components/CategoryFilter.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { IconPlus } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  deleteBookmark,
  getBookmarks,
  toggleFavorite,
} from '../services/bookmarkService.js';
import { getCategories } from '../services/categoryService.js';

export default function Bookmarks({ favoritesOnly = false }) {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bookmarks, setBookmarks] = useState([]);
  const [categoryNames, setCategoryNames] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== 'all') params.category = category;
      if (favoritesOnly) params.favorite = 'true';
      const result = await getBookmarks(params);
      setBookmarks(result.data);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, favoritesOnly]);

  const loadCategories = useCallback(async () => {
    try {
      const result = await getCategories();
      setCategoryNames(result.data.map((item) => item.name));
    } catch (error) {
      // The filter chips are secondary — surface the problem without blocking the list
      toast(`Could not load category filters: ${error.message}`, 'error');
    }
  }, [toast]);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Dashboard's "Add bookmark" shortcut links to /bookmarks?add=1
  useEffect(() => {
    if (searchParams.get('add') === '1') {
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (bookmark) => {
    setEditing(bookmark);
    setFormOpen(true);
  };

  const handleSaved = () => {
    const wasEditing = Boolean(editing);
    setFormOpen(false);
    setEditing(null);
    toast(wasEditing ? 'Bookmark updated' : 'Bookmark added');
    loadBookmarks();
    loadCategories();
  };

  const handleToggleFavorite = async (bookmark) => {
    try {
      const result = await toggleFavorite(bookmark._id);
      setBookmarks((prev) =>
        prev.map((item) => (item._id === bookmark._id ? result.data : item))
      );
      toast(result.message || 'Favorite updated');
      // On the favorites page an un-starred card should disappear from the list
      if (favoritesOnly && !result.data.isFavorite) loadBookmarks();
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteBookmark(deleting._id);
      toast('Bookmark deleted');
      setDeleting(null);
      loadBookmarks();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const isFiltered = search.trim() !== '' || category !== 'all' || favoritesOnly;

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>{favoritesOnly ? 'Favorites' : 'All Bookmarks'}</h1>
          <p className="page-subtitle">
            {favoritesOnly
              ? 'Your starred links — the ones you return to most.'
              : `${bookmarks.length} bookmark${bookmarks.length === 1 ? '' : 's'} saved.`}
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <IconPlus width={16} height={16} /> Add bookmark
        </button>
      </header>

      <div className="toolbar">
        <SearchBar onSearch={setSearch} />
        <CategoryFilter categories={categoryNames} active={category} onChange={setCategory} />
      </div>

      {loading ? (
        <Loader label="Loading bookmarks…" />
      ) : loadError ? (
        <EmptyState icon="⚠️" title="Could not load bookmarks" text={loadError}>
          <button className="btn btn-ghost" onClick={loadBookmarks}>
            Try again
          </button>
        </EmptyState>
      ) : bookmarks.length === 0 ? (
        isFiltered ? (
          <EmptyState
            icon="🔍"
            title="No bookmarks match"
            text="Try a different search term or clear the filters."
          />
        ) : (
          <EmptyState
            icon="🔗"
            title="No bookmarks yet"
            text="Save your first link — it will be stored in MongoDB and appear here."
          >
            <button className="btn btn-primary" onClick={openAdd}>
              <IconPlus width={16} height={16} /> Add bookmark
            </button>
          </EmptyState>
        )
      ) : (
        <div className="cards-grid">
          {bookmarks.map((bookmark) => (
            <BookmarkCard
              key={bookmark._id}
              bookmark={bookmark}
              onEdit={openEdit}
              onDelete={setDeleting}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}

      <BookmarkForm
        open={formOpen}
        bookmark={editing}
        categories={categoryNames}
        onClose={closeForm}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete bookmark?"
        message={
          deleting
            ? `"${deleting.title}" (${deleting.url}) will be permanently removed from the database.`
            : ''
        }
        busy={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}
