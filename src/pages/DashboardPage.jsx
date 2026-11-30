import { useState } from 'react';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Icon from '../components/Icon.jsx';
import { EmptyState, Notice, PageHeader } from '../components/Shared.jsx';
import {
  dateLabel,
  daysUntil,
  dueLabel,
  STATUSES,
  upcomingApplications,
  analyticsForApplications,
} from '../utils/workspace.js';

function Analytics({ applications }) {
  const values = analyticsForApplications(applications);
  const metrics = [
    ['Response rate', values.responseRate, `${values.responded} responses`],
    ['Interview rate', values.interviewRate, `${values.interviews} interviews`],
    ['Offer rate', values.offerRate, `${values.offers} offers`],
  ];
  return <section className="panel analytics-panel" aria-labelledby="analytics-heading">
    <div className="panel-heading"><div><h2 id="analytics-heading">Search analytics</h2><p>How your applications are moving through the pipeline.</p></div></div>
    <div className="analytics-grid">{metrics.map(([label, value, detail]) => <div className="analytics-metric" key={label}><strong>{value}%</strong><span>{label}</span><small>{detail} of {values.total} applications</small></div>)}</div>
    <p className="panel-footnote">Response rate includes Interviewing, Offer, and Rejected applications.</p>
  </section>;
}

function MetricStrip({ applications }) {
  const values = [
    ['Applications', applications.length],
    [
      'In progress',
      applications.filter((item) => ['Saved', 'Applied', 'Interviewing'].includes(item.status))
        .length,
    ],
    ['Interviews', applications.filter((item) => item.status === 'Interviewing').length],
    ['Offers', applications.filter((item) => item.status === 'Offer').length],
  ];
  return (
    <dl className="metric-strip">
      {values.map(([label, value]) => (
        <div className="metric" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function NextStep({ application, onEdit }) {
  return (
    <section className="panel next-step-panel" aria-labelledby="next-step-heading">
      <div className="panel-heading">
        <h2 id="next-step-heading">Your next move</h2>
        {application && <span className="next-step-due">{dueLabel(application.deadline)}</span>}
      </div>
      {application ? (
        <>
          <div className="next-step-identity">
            <h3>{application.company}</h3>
            <p>{application.role}</p>
          </div>
          <p className="next-step-notes">
            {application.notes || 'Review the role and decide what you need before the deadline.'}
          </p>
          <dl className="next-step-facts">
            <div>
              <dt>Stage</dt>
              <dd>{application.status}</dd>
            </div>
            <div>
              <dt>Deadline</dt>
              <dd>{dateLabel(application.deadline)}</dd>
            </div>
          </dl>
          <button className="primary-button" type="button" onClick={() => onEdit(application)}>
            Review application
            <Icon name="arrow" size={16} />
          </button>
        </>
      ) : (
        <EmptyState
          title="No deadlines ahead"
          action={() => onEdit({})}
          label="Plan an application"
        >
          Add a role and a deadline to see your next move here.
        </EmptyState>
      )}
    </section>
  );
}

function DeadlineQueue({ upcoming, onEdit }) {
  return (
    <section className="panel deadlines-panel" aria-labelledby="deadlines-heading">
      <div className="panel-heading">
        <div>
          <h2 id="deadlines-heading">Due next</h2>
          <p>Make room for the important ones.</p>
        </div>
        <a className="text-button" href="#applications">
          View all
          <Icon name="arrow" size={15} />
        </a>
      </div>
      {!upcoming.length ? (
        <EmptyState
          title="Your next step starts here"
          action={() => onEdit({})}
          label="Add an application"
        >
          Save an application and its deadline to build your plan.
        </EmptyState>
      ) : (
        <ul className="deadline-list">
          {upcoming.map((item) => (
            <li key={item.id}>
              <div className="deadline-date">
                <strong>{dateLabel(item.deadline, { day: '2-digit' })}</strong>
                <span>{dateLabel(item.deadline, { month: 'short' })}</span>
              </div>
              <div className="deadline-identity">
                <button className="identity-button" type="button" onClick={() => onEdit(item)}>
                  {item.company}
                </button>
                <p>{item.role}</p>
              </div>
              <div className="deadline-meta">
                <span className={`deadline-when ${daysUntil(item.deadline) <= 1 ? 'is-soon' : ''}`}>
                  {dueLabel(item.deadline)}
                </span>
                <span className="muted">{item.status}</span>
              </div>
              <button
                type="button"
                className="icon-button review-button"
                aria-label={`Review ${item.company}`}
                onClick={() => onEdit(item)}
              >
                <Icon name="chevron" size={17} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Pipeline({ applications }) {
  const counts = STATUSES.map((name) => ({
    name,
    value: applications.filter((item) => item.status === name).length,
  }));
  const maximum = Math.max(1, ...counts.map((item) => item.value));
  return (
    <section className="panel pipeline-panel" aria-labelledby="pipeline-heading">
      <div className="panel-heading">
        <div>
          <h2 id="pipeline-heading">Your pipeline</h2>
          <p>{applications.length} applications, one clear picture.</p>
        </div>
      </div>
      <dl className="pipeline-list">
        {counts.map(({ name, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <span className="pipeline-track" aria-hidden="true">
                <span
                  className={
                    name === 'Interviewing' ? 'pipeline-fill is-highlighted' : 'pipeline-fill'
                  }
                  style={{ width: `${(value / maximum) * 100}%` }}
                />
              </span>
              <span className="pipeline-count">{value}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="panel-footnote">Counts update when you edit an application.</p>
    </section>
  );
}

function OnYourRadar({ applications, onEdit }) {
  const recent = applications
    .filter((item) => item.status !== 'Rejected')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 3);
  return (
    <section className="panel activity-panel" aria-labelledby="activity-heading">
      <div className="panel-heading">
        <div>
          <h2 id="activity-heading">On your radar</h2>
          <p>The roles you’re moving forward.</p>
        </div>
      </div>
      {!recent.length ? (
        <EmptyState title="A fresh page">Your saved roles will appear here.</EmptyState>
      ) : (
        <ul className="activity-list">
          {recent.map((item) => (
            <li key={item.id}>
              <div>
                <button className="identity-button" type="button" onClick={() => onEdit(item)}>
                  {item.company}
                </button>
                <p>{item.role}</p>
              </div>
              <span className={`stage-tag stage-${item.status.toLowerCase()}`}>{item.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Preparation({ applications }) {
  const saved = applications.filter((item) => item.status === 'Saved').length;
  const interviews = applications.filter((item) => item.status === 'Interviewing').length;
  const rows = [
    [
      '#applications',
      saved ? `${saved} saved roles to revisit` : 'Find a role worth saving',
      'Turn an interesting role into a plan.',
    ],
    [
      '#answers',
      interviews ? `${interviews} interviews to prepare for` : 'Keep a strong answer ready',
      'Your answer library is a good place to start.',
    ],
    ['#resumes', 'Bring your best resume', 'Choose the version that fits the role.'],
  ];
  return (
    <section className="panel focus-panel" aria-labelledby="focus-heading">
      <div className="panel-heading">
        <div>
          <h2 id="focus-heading">A little preparation</h2>
          <p>Keep the next step close.</p>
        </div>
      </div>
      {rows.map(([href, title, detail]) => (
        <a className="focus-row" href={href} key={href}>
          <span>
            <strong>{title}</strong>
            <span>{detail}</span>
          </span>
          <Icon name="arrow" size={16} />
        </a>
      ))}
    </section>
  );
}

export default function DashboardPage({ applications, saveApplications, firstName }) {
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const upcoming = upcomingApplications(applications).slice(0, 4);
  const thisWeek = upcomingApplications(applications).filter(
    (item) => daysUntil(item.deadline) <= 7,
  ).length;
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  function edit(record) {
    setMessage('');
    setEditing(record);
  }

  return (
    <>
      <PageHeader
        title={firstName ? `Make your next move, ${firstName}.` : 'Make your next move.'}
        description={`${today} · ${thisWeek} ${thisWeek === 1 ? 'deadline' : 'deadlines'} in the next 7 days.`}
      >
        <button type="button" className="primary-button" onClick={() => edit({})}>
          <Icon name="plus" size={17} />
          Add application
        </button>
      </PageHeader>
      <Notice>{message}</Notice>
      <div className="overview-grid">
        <MetricStrip applications={applications} />
        <NextStep application={upcoming[0]} onEdit={edit} />
        <DeadlineQueue upcoming={upcoming} onEdit={edit} />
        <Pipeline applications={applications} />
        <OnYourRadar applications={applications} onEdit={edit} />
        <Preparation applications={applications} />
        <Analytics applications={applications} />
      </div>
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
