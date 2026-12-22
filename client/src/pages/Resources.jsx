import { useEffect, useState } from 'react';
import resourceApi from '../api/resourceApi.js';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import Notice from '../components/common/Notice.jsx';
import {
  CopyIcon,
  FileTextIcon,
  LinkIcon,
  PlusIcon,
  TrashIcon,
} from '../components/common/Icons.jsx';
import { formatDate } from '../utils/dateUtils.js';
import { isValidHttpUrl } from '../utils/validation.js';

const LINK_TAGS = ['Portfolio', 'GitHub', 'LinkedIn', 'LeetCode', 'HackerRank', 'Other'];

const EMPTY_FORM = { label: '', url: '', tag: '' };

function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand('copy');
  } finally {
    area.remove();
  }
  return Promise.resolve();
}

function ResourceForm({ kind, onClose, onSaved }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const isResume = kind === 'resume';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    const nextErrors = {};
    if (!values.label.trim()) nextErrors.label = isResume ? 'Resume name is required' : 'Link name is required';
    if (!values.url.trim()) nextErrors.url = 'URL is required';
    else if (!isValidHttpUrl(values.url.trim())) nextErrors.url = 'Enter a valid http(s) URL';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await resourceApi.create({
        kind,
        label: values.label.trim(),
        url: values.url.trim(),
        tag: values.tag.trim(),
      });
      onSaved();
    } catch (error) {
      setServerError(error.message || 'Could not save this entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="resource-form card" onSubmit={handleSubmit} noValidate>
      <h4>{isResume ? 'Add resume version' : 'Add quick link'}</h4>
      {serverError && (
        <Notice type="error" onClose={() => setServerError('')}>
          {serverError}
        </Notice>
      )}
      <div className="resource-form-grid">
        <div className="form-field">
          <label htmlFor={`resource-label-${kind}`}>
            {isResume ? 'Resume name' : 'Link name'}
          </label>
          <input
            id={`resource-label-${kind}`}
            type="text"
            placeholder={isResume ? 'e.g. Backend Java Resume' : 'e.g. Portfolio'}
            value={values.label}
            onChange={(event) => setValues((v) => ({ ...v, label: event.target.value }))}
            className={errors.label ? 'has-error' : ''}
          />
          {errors.label && <p className="field-error">{errors.label}</p>}
        </div>
        <div className="form-field">
          <label htmlFor={`resource-tag-${kind}`}>
            {isResume ? 'Target role tag' : 'Link type'}
          </label>
          {isResume ? (
            <input
              id={`resource-tag-${kind}`}
              type="text"
              placeholder="e.g. Backend, Full-Stack"
              value={values.tag}
              onChange={(event) => setValues((v) => ({ ...v, tag: event.target.value }))}
            />
          ) : (
            <select
              id={`resource-tag-${kind}`}
              value={values.tag}
              onChange={(event) => setValues((v) => ({ ...v, tag: event.target.value }))}
            >
              <option value="">Select a type</option>
              {LINK_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <div className="form-field">
        <label htmlFor={`resource-url-${kind}`}>
          {isResume ? 'PDF or Google Drive link' : 'Profile URL'}
        </label>
        <input
          id={`resource-url-${kind}`}
          type="url"
          placeholder="https://..."
          value={values.url}
          onChange={(event) => setValues((v) => ({ ...v, url: event.target.value }))}
          className={errors.url ? 'has-error' : ''}
        />
        {errors.url && <p className="field-error">{errors.url}</p>}
      </div>
      <div className="resource-form-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
          {saving ? 'Saving...' : `Save ${isResume ? 'resume' : 'link'}`}
        </button>
      </div>
    </form>
  );
}

export default function Resources() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formKind, setFormKind] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    resourceApi
      .list()
      .then((items) => setResources(items || []))
      .catch((err) => setError(err.message || 'Could not load your resumes and links.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const resumes = resources.filter((item) => item.kind === 'resume');
  const links = resources.filter((item) => item.kind === 'link');

  const handleCopy = async (url) => {
    setNotice('');
    try {
      await copyText(url);
      setNotice('Link copied to clipboard.');
    } catch {
      setNotice('Could not copy automatically. Open the link and copy it from the address bar.');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await resourceApi.remove(deleting._id);
      setResources((items) => items.filter((item) => item._id !== deleting._id));
      setDeleting(null);
      setNotice('Entry removed.');
    } catch (err) {
      setNotice(err.message || 'Could not remove this entry.');
    } finally {
      setDeleteBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading resumes and links..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const renderCard = (item) => (
    <article className="resource-item card" key={item._id}>
      <div className="resource-item-head">
        <span className={`resource-icon resource-icon-${item.kind}`} aria-hidden="true">
          {item.kind === 'resume' ? <FileTextIcon size={18} /> : <LinkIcon size={18} />}
        </span>
        <div className="resource-title">
          <strong>{item.label}</strong>
          <span className="resource-url" title={item.url}>
            {item.url}
          </span>
        </div>
        {item.tag && <span className="tag-chip">{item.tag}</span>}
      </div>
      <div className="resource-item-foot">
        <span className="muted small">Updated {formatDate(item.updatedAt)}</span>
        <div className="resource-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleCopy(item.url)}
          >
            <CopyIcon size={14} />
            <span>Copy Link</span>
          </button>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            Open
          </a>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => setDeleting(item)}
            aria-label={`Delete ${item.label}`}
            title={`Delete ${item.label}`}
          >
            <TrashIcon size={15} />
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <div className="page-stack resources-page">
      <div className="page-head">
        <div>
          <h2>Resumes &amp; Links</h2>
          <p className="muted">
            Keep your resume versions and profile links ready to paste into application forms.
          </p>
        </div>
      </div>

      {notice && (
        <Notice type="success" onClose={() => setNotice('')}>
          {notice}
        </Notice>
      )}

      <section className="resource-section">
        <div className="section-head">
          <div>
            <h3>Resume Versions</h3>
            <span className="muted small">PDF or Google Drive links with a target role tag</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setFormKind(formKind === 'resume' ? '' : 'resume')}
          >
            <PlusIcon size={15} />
            <span>Add Resume</span>
          </button>
        </div>
        {formKind === 'resume' && (
          <ResourceForm
            kind="resume"
            onClose={() => setFormKind('')}
            onSaved={() => {
              setFormKind('');
              setNotice('Resume saved.');
              load();
            }}
          />
        )}
        {resumes.length === 0 ? (
          <EmptyState
            icon={<FileTextIcon size={22} />}
            title="No resume versions saved"
            message="Save your Backend Java Resume, Full-Stack Resume or other versions to copy them quickly."
          />
        ) : (
          <div className="resource-list">{resumes.map(renderCard)}</div>
        )}
      </section>

      <section className="resource-section">
        <div className="section-head">
          <div>
            <h3>Quick Links</h3>
            <span className="muted small">Portfolio, GitHub, LinkedIn, LeetCode and more</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setFormKind(formKind === 'link' ? '' : 'link')}
          >
            <PlusIcon size={15} />
            <span>Add Link</span>
          </button>
        </div>
        {formKind === 'link' && (
          <ResourceForm
            kind="link"
            onClose={() => setFormKind('')}
            onSaved={() => {
              setFormKind('');
              setNotice('Link saved.');
              load();
            }}
          />
        )}
        {links.length === 0 ? (
          <EmptyState
            icon={<LinkIcon size={22} />}
            title="No quick links saved"
            message="Add your Portfolio, GitHub or LinkedIn once and copy them in one click."
          />
        ) : (
          <div className="resource-list">{links.map(renderCard)}</div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove this entry?"
        message={
          deleting
            ? `"${deleting.label}" will be removed from your saved ${deleting.kind === 'resume' ? 'resume versions' : 'quick links'}. This cannot be undone.`
            : ''
        }
        confirmLabel={deleteBusy ? 'Removing...' : 'Remove'}
        cancelLabel="Cancel"
        onCancel={() => !deleteBusy && setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        danger
      />
    </div>
  );
}
