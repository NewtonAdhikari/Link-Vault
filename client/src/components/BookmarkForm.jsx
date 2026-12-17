import { useEffect, useState } from 'react';
import { createCategory } from '../services/categoryService.js';
import { createBookmark, updateBookmark } from '../services/bookmarkService.js';
import { IconClose } from './Icons.jsx';
import { useToast } from './Toast.jsx';

const EMPTY = { title: '', url: '', description: '', category: 'General', tags: '' };

export default function BookmarkForm({ open, bookmark, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  // Re-seed the fields whenever the dialog opens for a different bookmark
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    setNewCategoryOpen(false);
    setNewCategory('');
    if (bookmark) {
      setForm({
        title: bookmark.title || '',
        url: bookmark.url || '',
        description: bookmark.description || '',
        category: bookmark.category || 'General',
        tags: (bookmark.tags || []).join(', '),
      });
    } else {
      // "General" is always available in the select, so it is the default
      setForm({ ...EMPTY });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bookmark]);

  // Close on Escape
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const setField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required';
    try {
      const parsed = new URL(form.url.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        next.url = 'URL must start with http:// or https://';
      }
    } catch {
      next.url = 'Enter a valid URL, for example https://example.com';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      // If the user typed a new category, create it first, then assign it
      let category = form.category;
      if (newCategoryOpen && newCategory.trim()) {
        const created = await createCategory(newCategory.trim());
        category = created.data.name;
      }

      const payload = {
        title: form.title.trim(),
        url: form.url.trim(),
        description: form.description.trim(),
        category,
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      };
      // Editing must not reset a favorite flag
      if (bookmark) payload.isFavorite = bookmark.isFavorite;

      const result = bookmark
        ? await updateBookmark(bookmark._id, payload)
        : await createBookmark(payload);
      onSaved(result.data, Boolean(bookmark));
    } catch (error) {
      if (error.errors) setErrors(error.errors);
      toast(error.message || 'Could not save the bookmark', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectOptions = Array.from(new Set(['General', ...categories]));

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={bookmark ? 'Edit bookmark' : 'Add bookmark'}
    >
      <div className="modal">
        <div className="modal-head">
          <h2>{bookmark ? 'Edit bookmark' : 'Add bookmark'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <IconClose width={16} height={16} />
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="bookmark-title">Title *</label>
            <input
              id="bookmark-title"
              value={form.title}
              onChange={setField('title')}
              placeholder="My favorite site"
              maxLength={120}
              autoFocus
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>

          <div className="field">
            <label htmlFor="bookmark-url">URL *</label>
            <input
              id="bookmark-url"
              value={form.url}
              onChange={setField('url')}
              placeholder="https://example.com"
              inputMode="url"
              maxLength={2048}
            />
            {errors.url && <p className="field-error">{errors.url}</p>}
          </div>

          <div className="field">
            <label htmlFor="bookmark-description">Description</label>
            <textarea
              id="bookmark-description"
              rows={2}
              value={form.description}
              onChange={setField('description')}
              placeholder="What is this link about?"
              maxLength={500}
            />
            {errors.description && <p className="field-error">{errors.description}</p>}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="bookmark-category">Category</label>
              {newCategoryOpen ? (
                <input
                  id="bookmark-category"
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  placeholder="New category name"
                  maxLength={40}
                  autoFocus
                />
              ) : (
                <select id="bookmark-category" value={form.category} onChange={setField('category')}>
                  {selectOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              )}
              {errors.category && <p className="field-error">{errors.category}</p>}
            </div>

            <div className="field">
              <label htmlFor="bookmark-tags">Tags (comma separated)</label>
              <input
                id="bookmark-tags"
                value={form.tags}
                onChange={setField('tags')}
                placeholder="frontend, docs"
              />
              {errors.tags && <p className="field-error">{errors.tags}</p>}
            </div>
          </div>

          <button
            type="button"
            className="link-btn"
            onClick={() => setNewCategoryOpen((value) => !value)}
          >
            {newCategoryOpen ? '← Pick an existing category' : '+ Create a new category instead'}
          </button>

          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : bookmark ? 'Save changes' : 'Add bookmark'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
