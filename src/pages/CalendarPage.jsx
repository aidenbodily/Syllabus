import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState, Field, Modal, Notice, PageHeader } from '../components/Shared.jsx';
import { applicationCalendarEvents } from '../utils/workspace.js';
import { recordSaveError } from '../utils/recordErrors.js';

function eventDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function timeLabel(value) {
  const date = eventDate(value);
  return date ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
}

function allEvents(applications) {
  return applications.flatMap((application) =>
    applicationCalendarEvents(application).map((event) => ({ ...event, application })),
  );
}

function EventForm({ event, applications, onCancel, onSave, onDelete, busy, error }) {
  const application = event?.application || applications[0];
  const [applicationId, setApplicationId] = useState(application?.id || '');
  const [title, setTitle] = useState(event?.title || '');
  const [start, setStart] = useState(event?.start || '');
  const [duration, setDuration] = useState(event?.duration || 45);
  const [location, setLocation] = useState(event?.location || '');
  const [notes, setNotes] = useState(event?.notes || '');

  function submit(formEvent) {
    formEvent.preventDefault();
    const selected = applications.find((item) => item.id === applicationId);
    if (!selected || !title.trim() || !start) return;
    onSave(selected, {
      id: event?.id || crypto.randomUUID(),
      title: title.trim().slice(0, 160),
      start,
      duration: Math.min(480, Math.max(15, Number(duration) || 45)),
      location: location.trim().slice(0, 160),
      notes: notes.trim().slice(0, 500),
    });
  }

  return <Modal title={event ? 'Edit calendar event' : 'Add calendar event'} onClose={onCancel}>
    <form className="form-grid" onSubmit={submit}>
      <Field label="Application" className="full-field"><select value={applicationId} onChange={(change) => setApplicationId(change.target.value)} disabled={Boolean(event)} required>{applications.map((item) => <option key={item.id} value={item.id}>{item.company} · {item.role}</option>)}</select></Field>
      <Field label="Event title" className="full-field"><input value={title} onChange={(change) => setTitle(change.target.value)} required maxLength={160} autoFocus placeholder="Interview, recruiter call, or follow-up" /></Field>
      <Field label="Date and time"><input type="datetime-local" value={start} onChange={(change) => setStart(change.target.value)} required /></Field>
      <Field label="Duration (minutes)"><input type="number" min="15" max="480" step="15" value={duration} onChange={(change) => setDuration(change.target.value)} /></Field>
      <Field label="Venue" className="full-field"><input value={location} onChange={(change) => setLocation(change.target.value)} maxLength={160} placeholder="Video link, office, or phone" /></Field>
      <Field label="Notes" className="full-field"><textarea value={notes} onChange={(change) => setNotes(change.target.value)} rows={3} maxLength={500} /></Field>
      <div className="full-field"><Notice error>{error}</Notice><div className="form-actions">{event && <button type="button" className="text-button danger-button" onClick={() => onDelete(event)} disabled={busy}>Delete</button>}<button type="button" className="secondary-button" onClick={onCancel} disabled={busy}>Cancel</button><button type="submit" className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save event'}</button></div></div>
    </form>
  </Modal>;
}

export default function CalendarPage({ applications, saveApplications }) {
  const events = allEvents(applications).sort((a, b) => eventDate(a.start) - eventDate(b.start));
  const [month, setMonth] = useState(() => {
    const first = eventDate(events[0]?.start) || new Date();
    return new Date(first.getFullYear(), first.getMonth(), 1);
  });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const monthLabel = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const upcoming = useMemo(() => events.filter((item) => eventDate(item.start) >= new Date()), [events]);

  async function saveEvent(application, event) {
    setBusy(true);
    try {
      await saveApplications((items) => items.map((item) => {
        if (item.id !== application.id) return item;
        const current = applicationCalendarEvents(item).filter((record) => record.id !== event.id);
        return { ...item, calendarEvents: [...current, event].sort((a, b) => eventDate(a.start) - eventDate(b.start)) };
      }));
      const savedDate = eventDate(event.start);
      if (savedDate) setMonth(new Date(savedDate.getFullYear(), savedDate.getMonth(), 1));
      setEditing(null);
      setError('');
      setMessage('Calendar event saved.');
    } catch (saveError) {
      setError(recordSaveError(saveError, 'applications'));
    } finally {
      setBusy(false);
    }
  }

  async function removeEvent(item) {
    if (busy || !window.confirm(`Delete ${item.title}?`)) return;
    setBusy(true);
    try {
      await saveApplications((items) => items.map((application) => {
        if (application.id !== item.application.id) return application;
        const remaining = applicationCalendarEvents(application).filter((event) => event.id !== item.id);
        return {
          ...application,
          calendarEvents: remaining,
          ...(remaining.length ? {} : { interviewAt: '', interviewDuration: 45, interviewLocation: '', interviewNotes: '' }),
        };
      }));
      setEditing(null);
      setMessage('Calendar event deleted.');
    } catch (saveError) {
      setError(recordSaveError(saveError, 'applications'));
    } finally {
      setBusy(false);
    }
  }

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = first.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((startOffset + days) / 7) * 7 }, (_, index) => {
    const day = index - startOffset + 1;
    return day > 0 && day <= days ? new Date(month.getFullYear(), month.getMonth(), day) : null;
  });
  function dayEvents(date) {
    return date ? events.filter((item) => { const value = eventDate(item.start); return value && value.getFullYear() === date.getFullYear() && value.getMonth() === date.getMonth() && value.getDate() === date.getDate(); }) : [];
  }

  return <>
    <PageHeader title="Calendar" description="Every scheduled event connected to an application.">
      <div className="page-header-actions"><button className="secondary-button" type="button" onClick={() => setDrawerOpen(true)}><Icon name="calendar" /> Upcoming events <span className="button-count">{upcoming.length}</span></button><button className="primary-button" type="button" disabled={!applications.length} onClick={() => { setError(''); setEditing({}); }}><Icon name="plus" /> Add event</button></div>
    </PageHeader>
    <Notice error>{error}</Notice><Notice>{message}</Notice>
    {!applications.length ? <section className="panel"><EmptyState title="Add an application first" label="View applications" action={() => { window.location.hash = 'applications'; }}>Calendar events must be connected to an application.</EmptyState></section> : <div className="calendar-layout">
      <section className="panel calendar-panel" aria-labelledby="calendar-month-heading">
        <div className="calendar-toolbar"><button className="icon-button" type="button" aria-label="Previous month" onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))}><Icon name="chevron" /></button><h2 id="calendar-month-heading">{monthLabel}</h2><button className="icon-button calendar-next" type="button" aria-label="Next month" onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))}><Icon name="chevron" /></button></div>
        <div className="calendar-grid" role="grid" aria-label={monthLabel}>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div className="calendar-weekday" role="columnheader" key={day}>{day}</div>)}{cells.map((date, index) => <div className={`calendar-day ${date ? '' : 'is-empty'}`} role="gridcell" key={`${date?.toISOString() || 'empty'}-${index}`}>{date && <><span className="calendar-day-number">{date.getDate()}</span>{dayEvents(date).map((item) => <button className="calendar-event" type="button" key={item.id} onClick={() => setEditing(item)} title={`${item.title} · ${item.application.company}`}><strong>{timeLabel(item.start)}</strong><span>{item.title}</span></button>)}</>}</div>)}</div>
      </section>
    </div>}
    {drawerOpen && <><button className="drawer-backdrop" type="button" aria-label="Close upcoming events" onClick={() => setDrawerOpen(false)} /><aside className="calendar-drawer" aria-labelledby="upcoming-events-heading"><div className="drawer-heading"><div><h2 id="upcoming-events-heading">Upcoming events</h2><p>{upcoming.length} scheduled</p></div><button className="icon-button" type="button" aria-label="Close upcoming events" onClick={() => setDrawerOpen(false)}><Icon name="close" /></button></div>{upcoming.length ? <ul className="calendar-event-list">{upcoming.map((item) => <li key={item.id}><span className="calendar-event-date">{eventDate(item.start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><button type="button" className="calendar-event-detail" onClick={() => { setDrawerOpen(false); setEditing(item); }}><strong>{item.title}</strong><span>{item.application.company} · {item.application.role}</span><small>{timeLabel(item.start)}{item.location ? ` · ${item.location}` : ''}</small></button></li>)}</ul> : <p className="muted">No upcoming events.</p>}</aside></>}
    {editing && <EventForm event={editing.id ? editing : null} applications={applications} onCancel={() => setEditing(null)} onSave={saveEvent} onDelete={removeEvent} busy={busy} error={error} />}
  </>;
}
