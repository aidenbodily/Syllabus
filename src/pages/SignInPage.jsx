import { Spinner } from '../components/Loading.jsx';

export default function SignInPage({ auth }) {
  return (
    <main className="auth-state auth-landing">
      <header className="auth-header">
        <a className="wordmark" href="/" aria-label="Syllabus home">
          <img src="/brand/syllabus-mark.svg" width="34" height="34" alt="" />
          <span translate="no">Syllabus</span>
        </a>
        <span className="auth-header-note">Your internship workspace</span>
      </header>

      <div className="auth-layout">
        <section className="auth-copy" aria-labelledby="sign-in-heading">
          <p className="eyebrow">A clearer way forward</p>
          <h1 id="sign-in-heading">Make your next move with confidence.</h1>
          <p className="auth-intro">
            Keep applications moving, reuse your strongest answers, and have the right resume ready
            when an opportunity arrives.
          </p>

          <div className="auth-preview" aria-label="Syllabus workspace preview">
            <div className="auth-preview-topline">
              <span>Overview</span>
              <span className="preview-status">Your internship search</span>
            </div>
            <div className="auth-preview-metrics">
              <div>
                <strong>12</strong>
                <span>Applications</span>
              </div>
              <div>
                <strong>3</strong>
                <span>Interviews</span>
              </div>
              <div>
                <strong>8</strong>
                <span>Saved answers</span>
              </div>
            </div>
            <div className="auth-preview-task">
              <span className="preview-dot" aria-hidden="true" />
              <div>
                <strong>Next move</strong>
                <span>Prepare for your next interview</span>
              </div>
              <span className="preview-arrow" aria-hidden="true">
                →
              </span>
            </div>
          </div>

          <ul className="auth-benefits">
            <li>
              <strong>Track every opportunity</strong>
              <span>See deadlines and progress at a glance.</span>
            </li>
            <li>
              <strong>Reuse your best answers</strong>
              <span>Keep strong stories ready to adapt.</span>
            </li>
            <li>
              <strong>Stay application-ready</strong>
              <span>Keep your resumes close and organized.</span>
            </li>
          </ul>
        </section>

        <section className="panel auth-panel" aria-labelledby="auth-panel-heading">
          <div className="auth-panel-mark" aria-hidden="true">
            ✦
          </div>
          <p className="eyebrow">Private workspace</p>
          <h2 id="auth-panel-heading">Start where you left off.</h2>
          <p>Your workspace is private to your Google account.</p>
          {auth.error && (
            <p className="auth-error" role="alert">
              {auth.error}
            </p>
          )}
          <button
            type="button"
            className="primary-button auth-sign-in"
            disabled={auth.busy}
            onClick={auth.authenticate}
          >
            {auth.busy ? (
              <Spinner />
            ) : (
              <span className="google-mark" aria-hidden="true">
                G
              </span>
            )}
            {auth.busy ? 'Signing in…' : 'Sign in with Google'}
          </button>
          <p className="auth-disclaimer">
            One account for your applications, answers, and resumes.
          </p>
        </section>
      </div>

      <footer className="auth-footer">
        Built for the work between finding an opportunity and landing it.
      </footer>
    </main>
  );
}
