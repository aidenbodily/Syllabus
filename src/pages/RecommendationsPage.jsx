import { jobPostingKey } from '../../shared/jobIdentity.js';
import { useEffect, useRef, useState } from 'react';

import JobSearchResult from '../components/JobSearchResult.jsx';
import { LoadingIndicator, Spinner } from '../components/Loading.jsx';
import { EmptyState, Field, Notice, PageHeader } from '../components/Shared.jsx';
import ResumeMatchControls from '../components/ResumeMatchControls.jsx';
import { useResumeMatch } from '../hooks/useResumeMatch.js';
import { useJobSearch } from '../hooks/useJobSearch.js';
import { safeLink } from '../utils/workspace.js';

const PAGE_SIZE = 20;
const levelNames = {
  internship: 'Internship',
  entry: 'Entry level',
  unspecified: 'Level not specified',
};
function isSaved(applications, item) {
  return applications.some(
    (record) =>
      record.recommendationId === item.id ||
      record.link === item.url ||
      item.duplicateIds?.includes(record.recommendationId) ||
      item.duplicateUrls?.includes(record.link) ||
      (jobPostingKey(record.link) &&
        jobPostingKey(record.link) === jobPostingKey(item.resolvedPostingUrl || item.url)),
  );
}

export default function RecommendationsPage({
  applications,
  saveApplications,
  applicationsReady = true,
  library,
}) {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [remote, setRemote] = useState(false);
  const [usOnly, setUsOnly] = useState(true);
  const [level, setLevel] = useState('student');
  const [saving, setSaving] = useState('');
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);
  const firstNewHeading = useRef(null);
  // Put keyboard users at the first newly revealed job, including the last batch.
  useEffect(() => {
    if (shown > PAGE_SIZE) firstNewHeading.current?.focus();
  }, [shown]);
  const search = useJobSearch();
  const matching = useResumeMatch(library?.documents || []);
  function submit(event) {
    event.preventDefault();
    if (matching.loading) return;
    setShown(PAGE_SIZE);
    setMessage('');
    setSaveError('');
    void search.search({
      query: query.trim(),
      location: location.trim(),
      remote,
      level,
      region: usOnly ? 'us' : 'all',
      skills: matching.skills,
      resumeName: matching.selectedName,
    });
  }
  async function save(item) {
    if (saving) return;
    setSaving(item.id);
    setSaveError('');
    setMessage('');
    try {
      await saveApplications((items) =>
        isSaved(items, item)
          ? items
          : [
              ...items,
              {
                id: crypto.randomUUID(),
                recommendationId: item.id,
                company: item.company.slice(0, 80),
                role: item.title.slice(0, 120),
                status: 'Saved',
                deadline: item.deadline || '',
                location: item.location,
                link: safeLink(item.url),
                notes:
                  `${levelNames[item.level] || 'Check requirements'}. Source: ${item.source}. ${item.description}`.slice(
                    0,
                    500,
                  ),
                createdAt: Date.now(),
              },
            ],
      );
      setMessage(`${item.company} saved to your applications.`);
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving('');
    }
  }
  const results = search.result;
  const visibleCount = Math.min(shown, results?.jobs.length || 0);
  const nextCount = Math.min(PAGE_SIZE, (results?.jobs.length || 0) - visibleCount);
  const available = results?.sources.filter((source) => source.status === 'ok').length || 0;
  return (
    <>
      <PageHeader title="Search jobs" />
      <form className="job-search-form" onSubmit={submit} aria-label="Job search">
        <Field label="Search opportunities">
          <input
            type="search"
            value={query}
            required
            minLength={2}
            maxLength={160}
            name="query"
            autoComplete="off"
            placeholder="Role or skill…"
            onChange={(event) => setQuery(event.target.value)}
          />
        </Field>
        <Field label="Location">
          <input
            value={location}
            maxLength={100}
            name="location"
            autoComplete="off"
            placeholder="City or state…"
            onChange={(event) => setLocation(event.target.value)}
          />
        </Field>
        <div className="job-search-submit">
          <button
            className="primary-button"
            type="submit"
            disabled={search.loading || matching.loading}
            aria-busy={search.loading || matching.loading}
          >
            {(search.loading || matching.loading) && <Spinner />}
            {search.loading ? 'Searching…' : matching.loading ? 'Reading resume…' : 'Search jobs'}
          </button>
        </div>
        <details className="job-search-options">
          <summary>
            <span>Search options</span>
            <span className="job-search-option-summary">
              {usOnly ? 'US' : 'All locations'} ·{' '}
              {level === 'internship' ? 'Internships only' : 'Student opportunities'}
              {remote ? ' · Remote' : ''}
            </span>
          </summary>
          <div className="job-search-option-fields">
            <Field label="Experience">
              <select value={level} onChange={(event) => setLevel(event.target.value)}>
                <option value="student">Student opportunities</option>
                <option value="internship">Internships only</option>
              </select>
            </Field>
            <div className="job-search-actions">
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={usOnly}
                  onChange={(event) => setUsOnly(event.target.checked)}
                />
                US locations only
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={remote}
                  onChange={(event) => setRemote(event.target.checked)}
                />
                Remote only
              </label>
            </div>
          </div>
          {!matching.documents.length && !library?.loading && (
            <ResumeMatchControls matching={matching} loading={false} />
          )}
        </details>
        {(matching.documents.length > 0 || library?.loading) && (
          <ResumeMatchControls matching={matching} loading={library?.loading} />
        )}
      </form>
      <Notice error>{search.error || saveError}</Notice>
      <Notice>{message}</Notice>
      {search.loading && (
        <LoadingIndicator>Searching employer boards and job feeds…</LoadingIndicator>
      )}
      {results && (
        <>
          <div className="job-search-summary">
            <p>
              Showing {visibleCount} of {results.total} matches
              {results.refreshing ? ' so far' : ''} for “{search.criteria.query}”
            </p>
          </div>
          {(results.refreshing || results.enriching) && (
            <LoadingIndicator className="job-background-status">
              {results.refreshing
                ? 'Updating job feeds in the background.'
                : 'Reading original posting requirements…'}
            </LoadingIndicator>
          )}
          {results.sources.some((source) => source.status === 'unavailable' || source.stale) && (
            <p className="job-coverage-note">
              {results.sources.some((source) => source.status === 'unavailable')
                ? 'Some sources could not be reached.'
                : 'Some listings are cached. Check posting availability.'}
            </p>
          )}
          {!results.jobs.length && !results.refreshing && (
            <section className="job-search-empty">
              <EmptyState title="No matching jobs">
                Try a broader role, another location, or student opportunities instead of
                internships only.
              </EmptyState>
            </section>
          )}
          <div id="job-results" className="opportunity-list" aria-busy={search.loading}>
            {results.jobs.slice(0, shown).map((item, index) => {
              const saved = isSaved(applications, item);
              return (
                <JobSearchResult
                  key={item.id}
                  item={item}
                  saved={saved}
                  saving={saving}
                  applicationsReady={applicationsReady}
                  onSave={save}
                  headingRef={index === shown - PAGE_SIZE ? firstNewHeading : null}
                />
              );
            })}
          </div>
          {results.jobs.length > 0 && (
            <div className="job-results-footer">
              <p role="status" aria-live="polite">
                {visibleCount} of {results.jobs.length} loaded jobs shown
              </p>
              {nextCount > 0 && (
                <button
                  className="secondary-button"
                  type="button"
                  aria-controls="job-results"
                  onClick={() => setShown((count) => count + PAGE_SIZE)}
                >
                  Load {nextCount} more jobs
                </button>
              )}
            </div>
          )}
          {results.total > results.jobs.length && (
            <p className="job-result-limit">
              Top {results.jobs.length} matches loaded. Narrow your search to see other matches.
            </p>
          )}
          <details className="job-source-details">
            <summary>
              Sources and coverage{' '}
              <span className="muted">
                ({available}/{results.sources.length} available)
              </span>
            </summary>
            {search.criteria.skills?.length > 0 && (
              <p className="muted">
                Ordered by eligibility and search relevance, then recognized skill overlap with{' '}
                {search.criteria.resumeName}. This is not an employer’s ATS score.
              </p>
            )}
            <p className="muted">
              Feeds refresh in the background. Cached listings may be older when a source is
              unavailable. Coverage includes selected employer boards and US remote feeds.
            </p>
            <ul>
              {results.sources.map((source) => (
                <li key={source.id}>
                  <span>{source.label}</span>
                  <span>
                    {source.status === 'ok'
                      ? `${source.count} listings${source.truncated ? ' · coverage limit reached' : ''}${source.stale ? ` · cached ${new Date(source.fetchedAt).toLocaleString()}` : ''}${source.refreshFailed ? ' · refresh unavailable' : ''}`
                      : source.status === 'loading'
                        ? 'Downloading listings'
                        : 'Unavailable'}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      {!results && !search.loading && !search.error && (
        <p className="job-search-empty">Undergraduate internships appear first.</p>
      )}
    </>
  );
}
