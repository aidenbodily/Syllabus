import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState, Notice, PageHeader, SearchField } from '../components/Shared.jsx';

// Synthetic listings carry over the existing HTML prototype. Replace this
// array with an approved discovery service when the team has one.
const suggestions = [
  {
    id: 'northstar',
    company: 'Northstar Labs',
    role: 'Software Engineering Intern',
    location: 'Remote',
    term: 'Summer 2027',
    description: 'Build tools that help students find and apply for opportunities.',
    tags: ['JavaScript', 'React'],
  },
  {
    id: 'summit',
    company: 'Summit Systems',
    role: 'Frontend Developer Intern',
    location: 'Salt Lake City, UT',
    term: 'Summer 2027',
    description: 'Create accessible dashboards for teams managing complex projects.',
    tags: ['HTML/CSS', 'UI design'],
  },
  {
    id: 'canyon',
    company: 'Canyon Data',
    role: 'Web Applications Intern',
    location: 'Boise, ID',
    term: 'Fall 2027',
    description: 'Work with a small team to turn data into useful customer products.',
    tags: ['JavaScript', 'Firebase'],
  },
  {
    id: 'bluebird',
    company: 'Bluebird Health',
    role: 'Product Design Intern',
    location: 'Remote',
    term: 'Summer 2027',
    description: 'Help design simple, human-centered experiences for patients and staff.',
    tags: ['Figma', 'Research'],
  },
];

function isSaved(applications, item) {
  return applications.some(
    (record) =>
      record.recommendationId === item.id ||
      (record.company === item.company && record.role === item.role),
  );
}

export default function RecommendationsPage({ applications, saveApplications }) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const visible = suggestions.filter((item) =>
    `${item.company} ${item.role} ${item.location} ${item.term} ${item.tags.join(' ')}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  async function save(item) {
    try {
      await saveApplications((items) =>
        isSaved(items, item)
          ? items
          : [
              ...items,
              {
                id: crypto.randomUUID(),
                recommendationId: item.id,
                company: item.company,
                role: item.role,
                status: 'Saved',
                deadline: '',
                location: item.location,
                link: '',
                notes: `${item.term}. ${item.description}`,
                createdAt: Date.now(),
              },
            ],
      );
      setError('');
      setMessage(`${item.company} saved to your applications.`);
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <>
      <PageHeader
        title="Discover your next step"
        description="A preview of how opportunities could fit into your workspace."
      />
      <p className="preview-explanation">
        These roles are fictional examples, not live job listings or personalized recommendations.
      </p>
      <div className="filter-bar">
        <SearchField
          label="Search opportunities"
          placeholder="Search role, skill, or location…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span className="result-count">{visible.length} example roles</span>
      </div>
      <Notice error>{error}</Notice>
      <Notice>{message}</Notice>
      {!visible.length && (
        <section className="panel">
          <EmptyState title="No matching examples" label="Clear search" action={() => setQuery('')}>
            Try a different company, role, or location.
          </EmptyState>
        </section>
      )}
      <div className="opportunity-list">
        {visible.map((item) => {
          const saved = isSaved(applications, item);
          return (
            <article className="panel opportunity-panel" key={item.id}>
              <div>
                <p className="company-label">{item.company}</p>
                <h2>{item.role}</h2>
                <p className="muted">
                  {item.location} · {item.term}
                </p>
                <p className="opportunity-description">{item.description}</p>
                <div className="tag-list">
                  {item.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="secondary-button"
                disabled={saved}
                onClick={() => save(item)}
              >
                <Icon name={saved ? 'check' : 'plus'} size={16} />
                {saved ? 'Saved to applications' : 'Save role'}
                <span className="sr-only">: {item.company}</span>
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}
