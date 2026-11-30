import { useEffect, useRef, useState } from 'react';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Icon from '../components/Icon.jsx';
import { EmptyState, Modal, Notice, PageHeader, SearchField } from '../components/Shared.jsx';
import {
  dateLabel,
  dateTimeLabel,
  FOLLOW_UP_STATUSES,
  needsAttention,
  safeLink,
  STATUSES,
  calendarEventForApplication,
  applicationCalendarEvents,
  interpolateTemplate,
} from '../utils/workspace.js';
import { recordSaveError } from '../utils/recordErrors.js';

function EmailDraft({ application, templates, onClose }) {
  const available = templates.filter((item) => ['Follow-up', 'Interview thank-you'].includes(item.type));
  const [templateId, setTemplateId] = useState(available[0]?.id || '');
  const selected = available.find((item) => item.id === templateId) || available[0];
  const [subject, setSubject] = useState(selected ? interpolateTemplate(selected.subject, application) : '');
  const [body, setBody] = useState(selected ? interpolateTemplate(selected.body, application) : '');
  function changeTemplate(event) {
    const item = available.find((record) => record.id === event.target.value);
    setTemplateId(event.target.value);
    setSubject(item ? interpolateTemplate(item.subject, application) : '');
    setBody(item ? interpolateTemplate(item.body, application) : '');
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      onClose('Email draft copied.');
    } catch {
      // The editable draft remains available when clipboard permissions are blocked.
    }
  }
  return <Modal title={`Draft email for ${application.company}`} onClose={() => onClose()}>
    {!available.length ? <EmptyState title="No templates yet" label="Close" action={() => onClose()}>Create a follow-up or thank-you template first.</EmptyState> : <div className="form-grid">
      <label className="select-field full-field"><span>Template</span><select value={templateId} onChange={changeTemplate}>{available.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.type}</option>)}</select></label>
      <label className="form-field full-field"><span>Subject</span><input value={subject} onChange={(event) => setSubject(event.target.value)} /></label>
      <label className="form-field full-field"><span>Body</span><textarea rows={12} value={body} onChange={(event) => setBody(event.target.value)} /></label>
      <div className="form-actions full-field"><button type="button" className="secondary-button" onClick={() => onClose()}>Close</button><button type="button" className="primary-button" onClick={copy}>Copy email</button></div>
    </div>}
  </Modal>;
}

function downloadCalendar(application) {
  const event = calendarEventForApplication(application);
  if (!event) return;
  const url = URL.createObjectURL(new Blob([event], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${application.company}-${application.role}-interview.ics`.replace(/[^\w.-]+/g, '-');
  link.click();
  URL.revokeObjectURL(url);
}

export default function ApplicationsPage({ applications, saveApplications, templates = [] }) {
  const searchRef = useRef(null);
  const [query, setQuery] = useState(() => sessionStorage.getItem('syllabus-app-query') || '');
  const [filter, setFilter] = useState(() => sessionStorage.getItem('syllabus-app-filter') || 'all');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [savingId, setSavingId] = useState('');
  const [deleted, setDeleted] = useState(null);
  const [drafting, setDrafting] = useState(null);
  useEffect(() => {
    sessionStorage.setItem('syllabus-app-query', query);
    sessionStorage.setItem('syllabus-app-filter', filter);
  }, [filter, query]);
  useEffect(() => {
    function handleShortcut(event) {
      if (event.target.matches('input, select, textarea, [contenteditable="true"]')) return;
      if (event.key === '/') {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        openForm();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);
  function matchesFilter(item) {
    if (filter === 'all') return true;
    if (filter === 'attention') return needsAttention(item);
    return item.status === filter;
  }
  const visible = applications
    .filter(
      (item) =>
        matchesFilter(item) &&
        `${item.company} ${item.role} ${item.location || ''} ${item.notes || ''}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));

  function openForm(item = {}) {
    setEditing(item);
    setError('');
    setMessage('');
  }
  async function restoreDeleted() {
    if (!deleted || savingId) return;
    const record = deleted;
    setSavingId(record.id);
    try {
      await saveApplications((items) =>
        items.some((item) => item.id === record.id) ? items : [...items, record],
      );
      setDeleted(null);
      setMessage(`${record.company} restored.`);
    } catch (error) {
      setError(recordSaveError(error, 'applications'));
    } finally {
      setSavingId('');
    }
  }
  async function changeStage(item, status) {
    if (savingId === item.id) return;
    setSavingId(item.id);
    try {
      await saveApplications((items) =>
        items.map((record) =>
          record.id === item.id
            ? {
                ...record,
                status,
                emailFollowUp: status === record.status ? Boolean(record.emailFollowUp) : false,
              }
            : record,
        ),
      );
      setError('');
      setMessage(`${item.company} moved to ${status}.`);
    } catch (error) {
      setError(recordSaveError(error, 'applications'));
    } finally {
      setSavingId('');
    }
  }
  async function toggleFollowUp(item, checked) {
    if (savingId === item.id) return;
    setSavingId(item.id);
    try {
      await saveApplications((items) =>
        items.map((record) =>
          record.id === item.id ? { ...record, emailFollowUp: checked } : record,
        ),
      );
      setError('');
      setMessage(`${item.company} follow-up reminder ${checked ? 'enabled' : 'cleared'}.`);
    } catch (error) {
      setError(recordSaveError(error, 'applications'));
    } finally {
      setSavingId('');
    }
  }

  return (
    <>
      <PageHeader title="Applications" description="A clear view of every possibility.">
        <button type="button" className="primary-button" onClick={() => openForm()}>
          <Icon name="plus" />
          Add application
        </button>
      </PageHeader>
      <div className="filter-bar">
        <SearchField
          inputRef={searchRef}
          label="Search applications"
          placeholder="Search company, role, or notes…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label className="select-field">
          <span className="sr-only">Filter by stage</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All stages</option>
            <option value="attention">Needs attention</option>
            {STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
        <span className="result-count">
          {visible.length} of {applications.length} applications
        </span>
      </div>
      <Notice error>{error}</Notice>
      <Notice>
        {message}
        {deleted && (
          <button type="button" className="text-button notice-action" onClick={restoreDeleted}>
            Undo
          </button>
        )}
      </Notice>
      <section className="panel table-panel" aria-label="Application list">
        {visible.length ? (
          <table className="application-table">
            <caption className="sr-only">Applications matching your filters</caption>
            <thead>
              <tr>
                <th scope="col">Company / role</th>
                <th scope="col">Stage</th>
                <th scope="col">Follow up Email</th>
                <th scope="col">Deadline</th>
                <th scope="col">Location</th>
                <th scope="col">Updated</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const link = safeLink(item.link);
                return (
                  <tr key={item.id}>
                    <th scope="row">
                      <button
                        className="identity-button"
                        type="button"
                        onClick={() => openForm(item)}
                      >
                        {item.company}
                      </button>
                      <span className="table-role">{item.role}</span>
                    </th>
                    <td data-label="Stage">
                      <select
                        className={`stage-select stage-${item.status.toLowerCase()}`}
                        aria-label={`Stage for ${item.company}`}
                        value={item.status}
                        disabled={savingId === item.id}
                        onChange={(event) => changeStage(item, event.target.value)}
                      >
                        {STATUSES.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Follow up Email">
                      {FOLLOW_UP_STATUSES.includes(item.status) && (
                        <label className="checkbox-field">
                          <input
                            type="checkbox"
                            checked={Boolean(item.emailFollowUp)}
                            disabled={savingId === item.id}
                            aria-label={`Follow up Email for ${item.company}`}
                            onChange={(event) => toggleFollowUp(item, event.target.checked)}
                          />
                          <span>Follow up Email</span>
                        </label>
                      )}
                    </td>
                    <td data-label="Deadline">{dateLabel(item.deadline)}</td>
                    <td data-label="Location">{item.location || 'Not specified'}</td>
                    <td data-label="Updated">{dateTimeLabel(item.updatedAt || item.createdAt)}</td>
                    <td className="table-action">
                      {link && (
                        <a
                          className="icon-button"
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open job link for ${item.company}`}
                        >
                          <Icon name="external" />
                        </a>
                      )}
                      <button
                        className="icon-button"
                        type="button"
                        aria-label={`Edit ${item.company}`}
                        onClick={() => openForm(item)}
                      >
                        <Icon name="arrow" />
                      </button>
                      {applicationCalendarEvents(item).length > 0 && <button className="icon-button" type="button" aria-label={`Add ${item.company} interview to calendar`} onClick={() => downloadCalendar(item)}><Icon name="calendar" /></button>}
                      {templates.length > 0 && <button className="icon-button" type="button" aria-label={`Draft email for ${item.company}`} onClick={() => setDrafting(item)}><Icon name="mail" /></button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState
            title={applications.length ? 'No matching applications' : 'Your tracker starts here'}
            label={applications.length ? 'Clear filters' : 'Add your first application'}
            action={
              applications.length
                ? () => {
                    setQuery('');
                    setFilter('all');
                  }
                : () => openForm()
            }
          >
            {applications.length
              ? 'Try another company name or stage.'
              : 'Save a role, give it a deadline, and keep the next step in view.'}
          </EmptyState>
        )}
      </section>
      {editing && (
        <ApplicationForm
          record={editing}
          saveApplications={saveApplications}
          onClose={() => setEditing(null)}
          onSaved={(text, result) => {
            setEditing(null);
            setMessage(text);
            setDeleted(result?.deleted || null);
          }}
        />
      )}
      {drafting && <EmailDraft application={drafting} templates={templates} onClose={(text) => { setDrafting(null); if (text) setMessage(text); }} />}
    </>
  );
}
