import { Field, Notice } from './Shared.jsx';
import { LoadingIndicator } from './Loading.jsx';

export default function ResumeMatchControls({ matching, loading }) {
  if (!matching.documents.length)
    return (
      <div className="job-resume-empty">
        {loading ? (
          <LoadingIndicator>Loading resumes…</LoadingIndicator>
        ) : (
          <a className="text-button" href="#resumes">
            Upload a resume for skill matching
          </a>
        )}
      </div>
    );
  return (
    <div className="job-resume-controls">
      <Field label="Rank using resume" className="job-resume-picker">
        <select
          name="resume"
          value={matching.selectedId}
          disabled={loading}
          onChange={(event) => matching.select(event.target.value)}
        >
          <option value="">Standard order (no resume)</option>
          {matching.documents.map((document) => (
            <option value={document.id} key={document.id}>
              {document.name}
              {document.isDefault ? ' (default)' : ''}
            </option>
          ))}
        </select>
      </Field>
      <div className="job-resume-status">
        {matching.loading ? (
          <LoadingIndicator>Reading resume…</LoadingIndicator>
        ) : matching.labels.length ? (
          <details>
            <summary>{matching.labels.length} resume skills recognized</summary>
            <div className="job-resume-details">
              <p className="job-resume-skills">{matching.labels.join(', ')}</p>
              <p>Resume text stays in your browser. Search receives only recognized skills.</p>
            </div>
          </details>
        ) : matching.selectedId && !matching.error ? (
          <p>No supported skills recognized. Jobs keep their standard order.</p>
        ) : null}
      </div>
      <Notice error>{matching.error}</Notice>
    </div>
  );
}
