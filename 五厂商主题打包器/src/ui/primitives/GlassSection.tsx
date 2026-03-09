import type { PropsWithChildren, ReactNode } from 'react';

interface GlassSectionProps extends PropsWithChildren {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function GlassSection({ title, description, actions, className, children }: GlassSectionProps) {
  return (
    <section className={`glass-section ${className ?? ''}`.trim()}>
      <div className="glass-section-head">
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="glass-section-actions">{actions}</div>}
      </div>
      <div className="glass-section-body">{children}</div>
    </section>
  );
}
