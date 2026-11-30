import { useState } from 'react';
import Icon from './Icon.jsx';
import { Modal } from './Shared.jsx';

const pages = [
  ['dashboard', 'Overview'],
  ['applications', 'Applications'],
  ['calendar', 'Calendar'],
  ['answers', 'Answer library'],
  ['templates', 'Email templates'],
  ['resumes', 'Resumes'],
  ['recommendations', 'Discover'],
];

function Wordmark({ size }) {
  return (
    <a className="wordmark" href="#dashboard" aria-label="Syllabus overview">
      <img src="/brand/syllabus-mark.svg" width={size} height={size} alt="" />
      <span translate="no">Syllabus</span>
    </a>
  );
}

function Navigation({ currentPage, onNavigate }) {
  return (
    <nav className="workspace-nav" aria-label="Primary navigation">
      {pages.map(([id, label]) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={currentPage === id ? 'page' : undefined}
          onClick={onNavigate}
        >
          <Icon name={id} />
          <span>{label}</span>
        </a>
      ))}
    </nav>
  );
}

// A pressed toggle means dark mode is on. The icon shows the mode you'll switch to.
function ThemeToggle({ theme, onToggle, compact = false }) {
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className={compact ? 'icon-button' : 'text-button theme-toggle'}
      aria-pressed={dark}
      aria-label={compact ? 'Dark mode' : undefined}
      onClick={onToggle}
    >
      <Icon name={dark ? 'sun' : 'moon'} size={compact ? 20 : 16} />
      {!compact && 'Dark mode'}
    </button>
  );
}

function Account({ auth, storageBusy }) {
  const user = auth.user;
  const name = user?.displayName || user?.email || 'Local workspace';
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  return (
    <div className="account">
      <div className="person-row">
        <span className="person-avatar" aria-hidden="true">
          {initials}
        </span>
        <div>
          <strong>{name}</strong>
          <span>{user ? user.email : 'Saved in this browser'}</span>
        </div>
      </div>
      <button
        type="button"
        className="secondary-button"
        disabled={!auth.ready || auth.busy || storageBusy}
        onClick={auth.authenticate}
      >
        {auth.busy ? 'Please wait…' : user ? 'Sign out' : 'Sign in with Google'}
      </button>
    </div>
  );
}

export default function AppLayout({
  currentPage,
  auth,
  storageBusy,
  theme,
  onToggleTheme,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Skip to content
      </a>
      <div className="workspace-shell">
        <aside className="sidebar">
          <Wordmark size={30} />
          <div className="workspace-label">My internship search</div>
          <Navigation currentPage={currentPage} />
          <div className="sidebar-bottom">
            <p className="sidebar-note">A place for your next step.</p>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <Account auth={auth} storageBusy={storageBusy} />
          </div>
        </aside>
        <div className="workspace-content">
          <header className="mobile-header">
            <Wordmark size={26} />
            <div className="header-actions">
              <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
              <button
                className="icon-button"
                type="button"
                aria-label="Open menu"
                onClick={() => setMenuOpen(true)}
              >
                <Icon name="menu" size={21} />
              </button>
            </div>
          </header>
          <main id="main-content" tabIndex={-1} className="workspace-main">
            {children}
          </main>
        </div>
      </div>
      {menuOpen && (
        <Modal title="Menu" onClose={() => setMenuOpen(false)}>
          <Navigation currentPage={currentPage} onNavigate={() => setMenuOpen(false)} />
          <div className="menu-account">
            <Account auth={auth} storageBusy={storageBusy} />
          </div>
        </Modal>
      )}
    </>
  );
}
