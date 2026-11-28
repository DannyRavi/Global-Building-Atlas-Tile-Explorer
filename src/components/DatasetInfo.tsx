import { OFFICIAL_LINKS } from '../lib/download-url';

const LINKS = [
  {
    href: OFFICIAL_LINKS.huggingFace,
    title: 'Hugging Face Dataset',
    description: 'zhu-xlab/GBA.LoD1',
    action: 'Browse the dataset repository',
  },
  {
    href: OFFICIAL_LINKS.github,
    title: 'GitHub Repository',
    description: 'zhu-xlab/GlobalBuildingAtlas',
    action: 'View source and project details',
  },
  {
    href: OFFICIAL_LINKS.documentation,
    title: 'How to Use the Data',
    description: 'Official dataset documentation',
    action: 'Read usage notes',
  },
] as const;

export function DatasetInfo() {
  return (
    <section className="panel info-panel" aria-labelledby="dataset-info-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Official sources</p>
          <h2 id="dataset-info-heading">Dataset Information</h2>
        </div>
      </div>

      <div className="info-grid">
        {LINKS.map((link) => (
          <a
            className="info-card"
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <h3>{link.title}</h3>
            <p>{link.description}</p>
            <span className="info-action">{link.action} ↗</span>
          </a>
        ))}
      </div>

      <p className="info-note">
        LoD1 and Polygon are independent datasets. A tile may be present in one and absent from the
        other; availability shown in this explorer is derived from the verified published listings.
      </p>
    </section>
  );
}
