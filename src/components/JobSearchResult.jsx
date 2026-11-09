import Icon from './Icon.jsx';
import { Spinner } from './Loading.jsx';
import { safeLink } from '../utils/workspace.js';

// Keep the scan view short; requirements and matching evidence are available on demand.
export default function JobSearchResult({
  item,
  saved,
  saving,
  applicationsReady,
  onSave,
  headingRef,
}) {
  const url = safeLink(item.url);
  const sourceUrl = safeLink(item.sourceUrl) || url;
  const workplace = item.workplace || (item.remote ? 'Remote' : '');
  const match = !item.detailsLimited && item.resumeMatch;
  const requirementStatus = item.detailsLimited
    ? item.detailsState === 'pending'
      ? 'Reading posting requirements…'
      : 'Open the posting to review requirements.'
    : '';
  return (
    <article className="opportunity-panel">
      <div className="job-card-content">
        <h2 tabIndex={-1} ref={headingRef}>
          {item.title}
        </h2>
        <p className="job-meta">
          <span className="company-label">{item.company}</span>
          {[
            item.location,
            workplace && !item.location.toLowerCase().includes(workplace.toLowerCase())
              ? workplace
              : '',
            item.level === 'internship'
              ? 'Internship'
              : item.level === 'entry'
                ? 'Entry level'
                : 'Level not specified',
            item.educationLevel === 'undergraduate'
              ? 'Undergraduate eligible'
              : item.educationLevel === 'graduate'
                ? 'Graduate degree'
                : '',
          ]
            .filter(Boolean)
            .map((part) => (
              <span key={part}>{part}</span>
            ))}
        </p>
        {requirementStatus && <p className="job-requirement-status">{requirementStatus}</p>}
        <details className="job-skill-match">
          <summary>
            {match
              ? match.score == null
                ? 'No listed skills recognized'
                : `${match.matched.length} of ${match.listed.length} listed skills matched`
              : 'Job details'}
          </summary>
          <div className="job-detail-body">
            {match && (
              <>
                <p>Matched: {match.matched.join(', ') || 'None recognized'}</p>
                {match.missing.length > 0 && (
                  <p>Not found in resume text: {match.missing.join(', ')}</p>
                )}
              </>
            )}
            {!item.detailsLimited && item.description && (
              <p>
                {item.description.slice(0, 2400)}
                {item.description.length > 2400 ? '…' : ''}
              </p>
            )}
            {item.tags?.length > 0 && <p>{item.tags.join(' · ')}</p>}
            {item.reasons?.[0] && <p className="job-match-reason">{item.reasons[0]}</p>}
            <p className="job-source">
              Source:{' '}
              {sourceUrl ? (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                  {item.source}
                </a>
              ) : (
                item.source
              )}
            </p>
          </div>
        </details>
      </div>
      <div className="job-card-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={saved || Boolean(saving) || !applicationsReady}
          onClick={() => void onSave(item)}
        >
          {saving === item.id ? <Spinner /> : <Icon name={saved ? 'check' : 'plus'} size={16} />}
          {saved ? 'Saved to applications' : saving === item.id ? 'Saving…' : 'Save role'}
          <span className="sr-only">: {item.company}</span>
        </button>
        {url && (
          <a className="job-posting-link" href={url} target="_blank" rel="noopener noreferrer">
            Open posting <Icon name="external" size={14} />
            <span className="sr-only">: {item.company}</span>
          </a>
        )}
      </div>
    </article>
  );
}
