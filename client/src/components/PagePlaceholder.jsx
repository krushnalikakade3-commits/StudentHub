import { Sparkles } from 'lucide-react';

/**
 * Reusable foundation placeholder for module routes that will be wired in Phases 6–7.
 */
function PagePlaceholder({ title, description, phaseLabel, icon: Icon = Sparkles }) {
  return (
    <section className="surface-card placeholder-card">
      <div className="placeholder-icon">
        <Icon size={26} />
      </div>
      <span className="placeholder-badge">{phaseLabel}</span>
      <h2 className="placeholder-title">{title}</h2>
      <p className="placeholder-description">{description}</p>
    </section>
  );
}

export default PagePlaceholder;
