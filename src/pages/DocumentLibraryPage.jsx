import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { LoadingIndicator } from '../components/Loading.jsx';
import {
  EmptyState,
  Field,
  Modal,
  Notice,
  PageHeader,
  SearchField,
} from '../components/Shared.jsx';
import { filterResumes, formatFileSize, prettyDate, safeLink } from '../utils/workspace.js';

function ResumeActions({ item, onEdit, onDelete, disabled }) {
  const [url, setUrl] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [downloading, setDownloading] = useState(false);
  useEffect(() => {
    const localUrl = item.file ? URL.createObjectURL(item.file) : '';
    setUrl(localUrl || safeLink(item.url));
    // Reclaim local object URLs when a file row changes or leaves the screen.
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [item.file, item.url]);
  async function download(event) {
    if (item.file) return; // A local blob URL already honors the download attribute.
    event.preventDefault();
    if (downloading) return;
    setDownloading(true);
    setDownloadError('');
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Download failed.');
      const blobUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = item.originalName || item.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      setDownloadError('Could not download this file. Try Open or retry the download.');
    } finally {
      setDownloading(false);
    }
  }
  return (
    <div className="resume-actions">
      <div className="card-actions">
        {url && (
          <>
            <a className="text-button" href={url} target="_blank" rel="noopener noreferrer">
              Open<span className="sr-only"> {item.name}</span>
            </a>
            <a
              className="text-button"
              href={url}
              onClick={download}
              aria-disabled={downloading}
              download={item.originalName || item.name}
            >
              Download<span className="sr-only"> {item.name}</span>
            </a>
          </>
        )}
        <button className="text-button" type="button" disabled={disabled} onClick={onEdit}>
          Edit<span className="sr-only"> {item.name}</span>
        </button>
        <button
          className="text-button danger-button"
          type="button"
          disabled={disabled}
          onClick={onDelete}
        >
          Delete<span className="sr-only"> {item.name}</span>
        </button>
      </div>
      <Notice error>{downloadError}</Notice>
    </div>
  );
}

export default function DocumentLibraryPage({ library, user }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(null);
  const picker = useRef(null);
  const disabled = library.busy || library.loading || !library.loaded;
  const visible = filterResumes(library.documents, query, sort);

  function chooseFiles(files) {
    if (!disabled) void library.upload(Array.from(files));
  }
  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const succeeded = await library.edit(editing, {
      name: data.get('name'),
      tags: data.get('tags'),
      isDefault: data.get('isDefault') === 'on',
    });
    if (succeeded) setEditing(null);
  }
  function remove(item) {
    if (window.confirm(`Delete “${item.name}”?`)) void library.remove(item);
  }

  return (
    <>
      <PageHeader title="Resumes" description="The right version, ready for the right role.">
        <button
          className="primary-button"
          type="button"
          disabled={disabled}
          onClick={() => picker.current.click()}
        >
          <Icon name="upload" />
          Upload resume
        </button>
      </PageHeader>
      <input
        ref={picker}
        aria-label="Resume files"
        className="sr-only"
        tabIndex={-1}
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple
        disabled={disabled}
        onChange={(event) => {
          chooseFiles(event.target.files);
          event.target.value = '';
        }}
      />
      <section
        aria-label="Drop resumes here"
        className={`upload-note ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          chooseFiles(event.dataTransfer.files);
        }}
      >
        <Icon name="resumes" size={24} />
        <div>
          <h2>A home for every version</h2>
          <p>PDF, DOC, or DOCX up to 10 MB. Drop files here or use Upload resume.</p>
          <p>
            {user
              ? `Cloud library for ${user.email}.`
              : 'Saved on this device. Sign in to open your cloud library.'}
          </p>
        </div>
      </section>
      <div className="filter-bar">
        <SearchField
          label="Search resumes"
          placeholder="Search name or tags…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label className="select-field">
          <span className="sr-only">Sort resumes</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
            <option value="size">Largest first</option>
          </select>
        </label>
        <span className="result-count">
          {library.documents.length} {library.documents.length === 1 ? 'file' : 'files'}
        </span>
      </div>
      {library.progress && (
        <div className="upload-progress">
          <p>Saving {library.progress.name}…</p>
          <progress aria-label="Resume upload progress" max={100} value={library.progress.value} />
        </div>
      )}
      {!editing && <Notice error>{library.error}</Notice>}
      <Notice>{library.message}</Notice>
      {library.error && !library.busy && !library.loading && (
        <button className="secondary-button" type="button" onClick={library.reload}>
          Reload resumes
        </button>
      )}
      {library.loading ? (
        <LoadingIndicator className="empty-state muted">Loading resumes…</LoadingIndicator>
      ) : (
        <>
          {!visible.length && (
            <section className="panel">
              <EmptyState
                title={library.documents.length ? 'No matching resumes' : 'No resumes yet'}
              >
                {library.documents.length
                  ? 'Try a different name or tag.'
                  : 'Upload a resume or drop it above to start your library.'}
              </EmptyState>
            </section>
          )}
          <div className="resume-grid" aria-busy={library.busy}>
            {visible.map((item) => (
              <article className="panel resume-panel" key={item.id}>
                <div className="resume-top">
                  <span className="file-type">{item.type}</span>
                  {item.isDefault && (
                    <span className="default-label">
                      <Icon name="check" size={14} />
                      Default resume
                    </span>
                  )}
                </div>
                <h2>{item.name}</h2>
                <p className="muted">
                  {formatFileSize(item.size)} · Added {prettyDate(item.uploadedAt)}
                </p>
                {!!item.tags?.length && (
                  <div className="tag-list">
                    {item.tags.map((tag, index) => (
                      <span key={`${tag}-${index}`}>{tag}</span>
                    ))}
                  </div>
                )}
                <ResumeActions
                  item={item}
                  disabled={disabled}
                  onEdit={() => setEditing(item)}
                  onDelete={() => remove(item)}
                />
              </article>
            ))}
          </div>
        </>
      )}
      {editing && (
        <Modal
          title="Edit resume"
          onClose={() => {
            if (!library.busy) setEditing(null);
          }}
        >
          <form className="form-grid" onSubmit={save}>
            <Field label="Display name" className="full-field">
              <input name="name" required maxLength={120} defaultValue={editing.name} autoFocus />
            </Field>
            <Field label="Tags (comma separated)" className="full-field">
              <input
                name="tags"
                maxLength={160}
                defaultValue={(editing.tags || []).join(', ')}
                placeholder="frontend, summer"
              />
            </Field>
            <label className="checkbox-field full-field">
              <input type="checkbox" name="isDefault" defaultChecked={editing.isDefault} />
              Use as my default resume
            </label>
            <div className="full-field">
              <Notice error>{library.error}</Notice>
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={library.busy}
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={library.busy}>
                  {library.busy ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
