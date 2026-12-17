import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import { IconEdit, IconPlus, IconTag, IconTrash } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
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
  // Inline rename: holds the category being edited plus its new name
  const [renaming, setRenaming] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    setError('');
    try {
      const result = await getCategories();
      setCategories(result.data);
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

  const startRename = (category) => {
    setRenaming(category);
    setRenameValue(category.name);
  };

  const cancelRename = () => {
    setRenaming(null);
    setRenameValue('');
  };

  const handleRename = async (event) => {
    event.preventDefault();
    if (!renaming) return;
    const newName = renameValue.trim();
    if (!newName) {
      toast('Enter a category name first', 'error');
      return;
    }
    if (newName.toLowerCase() === renaming.name.toLowerCase()) {
      cancelRename(); // nothing changed
      return;
    }
    setRenameBusy(true);
    try {
      const result = await updateCategory(renaming._id, newName);
      toast(result.message || 'Category renamed');
      cancelRename();
      loadCategories();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setRenameBusy(false);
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
            Group bookmarks by topic. Renaming a category updates its bookmarks too; deleting one
            moves its bookmarks back to "General".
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
        <EmptyState icon="⚠️" title="Could not load categories" text={error}>
          <button className="btn btn-ghost" onClick={loadCategories}>
            Try again
          </button>
        </EmptyState>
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
              {renaming && renaming._id === category._id ? (
                <form className="category-rename" onSubmit={handleRename}>
                  <input
                    value={renameValue}
                    onChange={(event) => setRenameValue(event.target.value)}
                    maxLength={40}
                    autoFocus
                    aria-label={`Rename category ${category.name}`}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={renameBusy}>
                    {renameBusy ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={cancelRename}
                    disabled={renameBusy}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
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
                  <div className="category-actions">
                    <button
                      className="icon-btn"
                      aria-label={`Rename category ${category.name}`}
                      title="Rename category"
                      onClick={() => startRename(category)}
                    >
                      <IconEdit width={15} height={15} />
                    </button>
                    <button
                      className="icon-btn danger"
                      aria-label={`Delete category ${category.name}`}
                      title="Delete category"
                      onClick={() => setDeleting(category)}
                    >
                      <IconTrash width={15} height={15} />
                    </button>
                  </div>
                </>
              )}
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
