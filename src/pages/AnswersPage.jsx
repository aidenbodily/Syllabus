import { useState } from 'react';
import {
  EmptyState,
  Field,
  Modal,
  Notice,
  PageHeader,
  SearchField,
} from '../components/Shared.jsx';
import Icon from '../components/Icon.jsx';
import { answerFromForm, CATEGORIES } from '../utils/workspace.js';
import AnswerCard from '../components/AnswerCard.jsx';
import { recordSaveError } from '../utils/recordErrors.js';

export default function AnswersPage({ answers, saveAnswers }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [deleted, setDeleted] = useState(null);

  function close() {
    if (dirty && !busy && !window.confirm('Discard your unsaved changes?')) return;
    setEditing(null);
    setDirty(false);
  }
  const visible = answers
    .filter(
      (item) =>
        (category === 'all' || item.category === category) &&
        `${item.question} ${item.answer}`.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.createdAt - a.createdAt);

  function openForm(item = {}) {
    setEditing(item);
    setDirty(false);
    setError('');
    setMessage('');
  }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const item = answerFromForm(new FormData(event.currentTarget), editing);
      await saveAnswers((items) =>
        editing.id
          ? items.map((record) => (record.id === item.id ? item : record))
          : [...items, item],
      );
      setDirty(false);
      setEditing(null);
      setError('');
      setMessage('Answer saved.');
    } catch (error) {
      setError(recordSaveError(error, 'answers'));
    } finally {
      setBusy(false);
    }
  }
  async function copy(item) {
    try {
      await navigator.clipboard.writeText(item.answer);
      setError('');
      setMessage('Answer copied.');
    } catch {
      setError('Clipboard access was blocked. Select and copy the answer text instead.');
    }
  }
  async function remove(item) {
    if (busy) return;
    if (!window.confirm('Delete this saved answer?')) return;
    setBusy(true);
    try {
      await saveAnswers((items) => items.filter((record) => record.id !== item.id));
      setError('');
      setMessage('Answer deleted.');
      setDeleted(item);
    } catch (error) {
      setError(recordSaveError(error, 'answers'));
    } finally {
      setBusy(false);
    }
  }
  async function restoreDeleted() {
    if (!deleted || busy) return;
    const record = deleted;
    setBusy(true);
    try {
      await saveAnswers((items) =>
        items.some((item) => item.id === record.id) ? items : [...items, record],
      );
      setDeleted(null);
      setMessage('Answer restored.');
    } catch (error) {
      setError(recordSaveError(error, 'answers'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Answer library" description="Your experience, ready to put into words.">
        <button type="button" className="primary-button" onClick={() => openForm()}>
          <Icon name="plus" />
          Add answer
        </button>
      </PageHeader>
      <div className="filter-bar">
        <SearchField
          label="Search answers"
          placeholder="Search your answers…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label className="select-field">
          <span className="sr-only">Filter by category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <span className="result-count">
          {visible.length} of {answers.length} answers
        </span>
      </div>
      {!editing && <Notice error>{error}</Notice>}
      <Notice>
        {message}
        {deleted && (
          <button type="button" className="text-button notice-action" onClick={restoreDeleted}>
            Undo
          </button>
        )}
      </Notice>
      {!visible.length && (
        <section className="panel">
          <EmptyState
            title={answers.length ? 'No matching answers' : 'Find your words once'}
            label={answers.length ? 'Clear filters' : 'Write an answer'}
            action={
              answers.length
                ? () => {
                    setQuery('');
                    setCategory('all');
                  }
                : () => openForm()
            }
          >
            {answers.length
              ? 'Try another search or category.'
              : 'Keep a useful introduction or project story ready for the next application.'}
          </EmptyState>
        </section>
      )}
      <div className="answer-grid">
        {visible.map((item) => (
          <AnswerCard
            key={item.id}
            answer={item}
            onCopy={() => copy(item)}
            onEdit={() => openForm(item)}
            onDelete={() => remove(item)}
            disabled={busy}
          />
        ))}
      </div>
      {editing && (
        <Modal title={editing.id ? 'Edit answer' : 'Add answer'} onClose={close}>
          <form onSubmit={save} onChange={() => setDirty(true)} className="form-grid">
            <Field label="Question" className="full-field">
              <input
                name="question"
                required
                maxLength={180}
                defaultValue={editing.question || ''}
                autoFocus
              />
            </Field>
            <Field label="Category" className="full-field">
              <select name="category" defaultValue={editing.category || 'About me'}>
                {CATEGORIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Answer" className="full-field">
              <textarea
                name="answer"
                rows={7}
                required
                maxLength={3000}
                defaultValue={editing.answer || ''}
              />
            </Field>
            <div className="full-field">
              <Notice error>{error}</Notice>
              <div className="form-actions">
                <button className="secondary-button" type="button" onClick={close} disabled={busy}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={busy}>
                  {busy ? 'Saving…' : 'Save answer'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
