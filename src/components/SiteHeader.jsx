export default function SiteHeader({ activePage }) {
  return (
    <header className="site-header">
      <a className="brand" href="#dashboard" aria-label="Syllabus home">
        <img src="/images/syllabusLogo.png" alt="" />
        <span>Syllabus</span>
      </a>
      <nav className="site-nav" aria-label="Primary navigation">
        <button id="sign-in-button" type="button">
          Sign in
        </button>
        {['dashboard', 'applications', 'answers', 'resumes'].map((page) => (
          <a
            className={activePage === page ? 'is-active' : ''}
            href={`#${page}`}
            aria-current={activePage === page ? 'page' : undefined}
            key={page}
          >
            {page[0].toUpperCase() + page.slice(1)}
          </a>
        ))}
      </nav>
    </header>
  );
}
