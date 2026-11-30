import { useState } from 'react';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Icon from '../components/Icon.jsx';
import { EmptyState, Notice, PageHeader, SearchField } from '../components/Shared.jsx';
import { dateLabel, FOLLOW_UP_STATUSES, safeLink, STATUSES } from '../utils/workspace.js';
import { recordSaveError } from '../utils/recordErrors.js';

export default function ApplicationsPage({ applications, saveApplications }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [savingId, setSavingId] = useState('');
  const visible = applications
    .filter(
      (item) =>
        (filter === 'all' || item.status === filter) &&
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
          label="Search applications"
          placeholder="Search company, role, or notes…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label className="select-field">
          <span className="sr-only">Filter by stage</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All stages</option>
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
      <Notice>{message}</Notice>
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
          onSaved={(text) => {
            setEditing(null);
            setMessage(text);
          }}
        />
      )}
    </>
  );
}
