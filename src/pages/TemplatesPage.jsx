import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState, Field, Modal, Notice, PageHeader } from '../components/Shared.jsx';
import { TEMPLATE_TYPES, templateFromForm } from '../utils/workspace.js';
import { recordSaveError } from '../utils/recordErrors.js';

const starter = {
  'Follow-up': {
    subject: 'Following up on {{role}} at {{company}}',
    body: 'Hello,\n\nI wanted to follow up on my application for the {{role}} position at {{company}}. I remain very interested in the opportunity and would be happy to provide anything else you need.\n\nThank you,',
  },
  'Interview thank-you': {
    subject: 'Thank you for discussing {{role}}',
    body: 'Hello,\n\nThank you for taking the time to speak with me about the {{role}} position at {{company}}. I enjoyed learning more about the team and the work.\n\nI appreciate your consideration and look forward to hearing from you.',
  },
};

export default function TemplatesPage({ templates, saveTemplates }) {
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function openForm(item = {}) {
    setEditing(item);
    setError('');
    setMessage('');
  }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const item = templateFromForm(new FormData(event.currentTarget), editing);
      await saveTemplates((items) => editing.id ? items.map((record) => record.id === item.id ? item : record) : [...items, item]);
      setEditing(null);
      setMessage('Template saved.');
    } catch (saveError) {
      setError(recordSaveError(saveError, 'email templates'));
    } finally {
      setBusy(false);
    }
  }
  async function remove(item) {
    if (busy || !window.confirm(`Delete the ${item.name} template?`)) return;
    setBusy(true);
    try {
      await saveTemplates((items) => items.filter((record) => record.id !== item.id));
      setMessage('Template deleted.');
    } catch (saveError) {
      setError(recordSaveError(saveError, 'email templates'));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <PageHeader title="Email templates" description="Keep thoughtful messages ready for the right moment.">
      <button type="button" className="primary-button" onClick={() => openForm({ type: 'Follow-up' })}><Icon name="plus" /> Add template</button>
    </PageHeader>
    <Notice error>{error}</Notice>
    <Notice>{message}</Notice>
    {!templates.length ? <section className="panel"><EmptyState title="Start with a reusable message" label="Create a template" action={() => openForm({ type: 'Follow-up' })}>Use placeholders like {'{{company}}'} and {'{{role}}'} to personalize drafts automatically.</EmptyState></section> : <div className="template-grid">
      {templates.map((item) => <article className="panel template-card" key={item.id}>
        <span className="eyebrow">{item.type}</span>
        <h2>{item.name}</h2>
        <p className="template-subject">{item.subject}</p>
        <p className="template-preview">{item.body}</p>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => openForm(item)}>Edit</button><button type="button" className="text-button danger-button" disabled={busy} onClick={() => remove(item)}>Delete</button></div>
      </article>)}
    </div>}
    {editing && <Modal title={editing.id ? 'Edit email template' : 'Add email template'} onClose={() => !busy && setEditing(null)}>
      <form onSubmit={save} className="form-grid">
        <Field label="Template name" className="full-field"><input name="name" required maxLength={100} defaultValue={editing.name || ''} autoFocus /></Field>
        <Field label="Type"><select name="type" defaultValue={editing.type || 'Follow-up'}>{TEMPLATE_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field>
        <Field label="Subject" className="full-field"><input name="subject" required maxLength={180} defaultValue={editing.subject || starter[editing.type || 'Follow-up'].subject} /></Field>
        <Field label="Body" className="full-field"><textarea name="body" required rows={10} maxLength={5000} defaultValue={editing.body || starter[editing.type || 'Follow-up'].body} /></Field>
        <p className="field-help full-field">Available placeholders: {'{{company}}'}, {'{{role}}'}, {'{{location}}'}, and {'{{status}}'}.</p>
        <div className="full-field"><Notice error>{error}</Notice><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setEditing(null)} disabled={busy}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save template'}</button></div></div>
      </form>
    </Modal>}
  </>;
}
