import { OFFICIAL_LINKS } from '../lib/download-url';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <p>
          Data source: <strong>Global Building Atlas</strong> · Dataset hosting:{' '}
          <strong>Hugging Face</strong> · Project:{' '}
          <a href={OFFICIAL_LINKS.github} target="_blank" rel="noopener noreferrer">
            GlobalBuildingAtlas
          </a>
        </p>
        <p className="footer-note">
          This explorer is a static discovery tool. It does not host, mirror, or proxy dataset
          files. Use of the data is subject to the dataset&apos;s published license and usage
          terms.
        </p>
      </div>
    </footer>
  );
}
