import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import { IconPlus, IconTag, IconTrash } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  createCategory,
  deleteCategory,
  getCategories,
} from '../services/categoryService.js';

export default function Categories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const result = await getCategories();
      setCategories(result.data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      toast('Enter a category name first', 'error');
      return;
    }
    setCreating(true);
    try {
      const result = await createCategory(name.trim());
      toast(`Category "${result.data.name}" created`);
      setName('');
      loadCategories();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const result = await deleteCategory(deleting._id);
      toast(result.message || 'Category deleted');
      setDeleting(null);
      loadCategories();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Categories</h1>
          <p className="page-subtitle">
            Group bookmarks by topic. Deleting a category moves its bookmarks back to "General".
          </p>
        </div>
      </header>

      <form className="category-create" onSubmit={handleCreate}>
        <div className="searchbar category-input">
          <IconTag width={16} height={16} />
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New category name, e.g. Learning"
            aria-label="New category name"
            maxLength={40}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={creating}>
          <IconPlus width={16} height={16} /> {creating ? 'Creating…' : 'Create category'}
        </button>
      </form>

      {loading ? (
        <Loader label="Loading categories…" />
      ) : error ? (
        <EmptyState icon="⚠️" title="Could not load categories" text={error} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="🏷️"
          title="No categories yet"
          text="Create your first category above, then assign it when adding bookmarks."
        />
      ) : (
        <div className="category-grid">
          {categories.map((category) => (
            <div key={category._id} className="card category-card">
              <div className="category-info">
                <span className="category-icon">
                  <IconTag width={16} height={16} />
                </span>
                <div>
                  <h3 className="category-name">{category.name}</h3>
                  <p className="category-count">
                    {category.bookmarkCount} bookmark{category.bookmarkCount === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
              <button
                className="icon-btn danger"
                aria-label={`Delete category ${category.name}`}
                title="Delete category"
                onClick={() => setDeleting(category)}
              >
                <IconTrash width={15} height={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete category?"
        message={
          deleting
            ? `"${deleting.name}" will be removed. ${deleting.bookmarkCount} bookmark(s) currently use it and will be moved to "General".`
            : ''
        }
        busy={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}
