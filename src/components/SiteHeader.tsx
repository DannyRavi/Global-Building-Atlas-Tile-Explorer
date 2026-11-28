import { OFFICIAL_LINKS } from '../lib/download-url';

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="40" height="40" focusable="false">
              <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <ellipse
                cx="24"
                cy="24"
                rx="6.4"
                ry="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M9 24h30M12 16h24M12 32h24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect x="27" y="12" width="9" height="9" fill="#22c55e" opacity="0.9" />
            </svg>
          </span>
          <div>
            <p className="eyebrow">Global Building Atlas</p>
            <h1>Global Building Atlas Explorer</h1>
            <p className="subtitle">Explore and download global building datasets</p>
          </div>
        </div>

        <nav className="header-links" aria-label="Project links">
          <a
            className="button button-on-dark"
            href={OFFICIAL_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub Repository
          </a>
          <a
            className="button button-on-dark"
            href={OFFICIAL_LINKS.huggingFace}
            target="_blank"
            rel="noopener noreferrer"
          >
            Hugging Face Dataset
          </a>
        </nav>
      </div>
    </header>
  );
}
