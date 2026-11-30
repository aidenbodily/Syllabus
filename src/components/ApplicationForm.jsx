import { useState } from 'react';
import { Field, Modal, Notice } from './Shared.jsx';
import { applicationCalendarEvents, applicationFromForm, STATUSES } from '../utils/workspace.js';
import { recordSaveError } from '../utils/recordErrors.js';

// Add or edit one application. Validation and storage errors stay inside the
// dialog so the user's typed values are never lost.
export default function ApplicationForm({ record, saveApplications, onClose, onSaved }) {
  const event = applicationCalendarEvents(record)[0];
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  function close() {
    if (dirty && !busy && !window.confirm('Discard your unsaved changes?')) return;
    onClose();
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const item = applicationFromForm(new FormData(event.currentTarget), record);
      await saveApplications((items) =>
        record.id
          ? items.map((existing) => (existing.id === item.id ? item : existing))
          : [...items, item],
      );
      setDirty(false);
      onSaved('Application saved.');
    } catch (error) {
      setError(recordSaveError(error, 'applications'));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (busy) return;
    if (!window.confirm(`Delete the ${record.company} application?`)) return;
    setBusy(true);
    try {
      await saveApplications((items) => items.filter((existing) => existing.id !== record.id));
      onSaved('Application deleted.', { deleted: record });
    } catch (error) {
      setError(recordSaveError(error, 'applications'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={record.id ? 'Application details' : 'Add application'} onClose={close}>
      <form onSubmit={save} onChange={() => setDirty(true)} className="form-grid">
        <Field label="Company" className="full-field">
          <input
            name="company"
            required
            maxLength={80}
            defaultValue={record.company || ''}
            autoFocus
          />
        </Field>
        <Field label="Role" className="full-field">
          <input name="role" required maxLength={120} defaultValue={record.role || ''} />
        </Field>
        <Field label="Stage">
          <select name="status" defaultValue={record.status || 'Saved'}>
            {STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </Field>
        <Field label="Deadline">
          <input name="deadline" type="date" defaultValue={record.deadline || ''} />
        </Field>
        <Field label="Location">
          <input name="location" maxLength={80} defaultValue={record.location || ''} />
        </Field>
        <Field label="Job link">
          <input name="link" type="url" placeholder="https://" defaultValue={record.link || ''} />
        </Field>
        <Field label="Notes" className="full-field">
          <textarea name="notes" rows={3} maxLength={500} defaultValue={record.notes || ''} />
        </Field>
        <div className="full-field form-section-heading">
          <h3>Interview details</h3>
          <p>Add these when an interview is scheduled.</p>
        </div>
        <Field label="Interview date and time">
          <input name="interviewAt" type="datetime-local" defaultValue={event?.start || record.interviewAt || ''} />
        </Field>
        <Field label="Duration (minutes)">
          <input name="interviewDuration" type="number" min="15" max="480" step="15" defaultValue={event?.duration || record.interviewDuration || 45} />
        </Field>
        <Field label="Interview venue" className="full-field">
          <input name="interviewLocation" maxLength={160} placeholder="Video link, office, or phone" defaultValue={event?.location || record.interviewLocation || ''} />
        </Field>
        <Field label="Interview preparation" className="full-field">
          <textarea name="interviewNotes" rows={2} maxLength={500} placeholder="Who you are meeting and what to prepare" defaultValue={event?.notes || record.interviewNotes || ''} />
        </Field>
        <div className="full-field">
          <Notice error>{error}</Notice>
          <div className="form-actions">
            {record.id && (
              <button type="button" className="text-button danger-button" onClick={remove} disabled={busy}>
                Delete<span className="sr-only"> {record.company}</span>
              </button>
            )}
            <button type="button" className="secondary-button" onClick={close} disabled={busy}>
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save application'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
