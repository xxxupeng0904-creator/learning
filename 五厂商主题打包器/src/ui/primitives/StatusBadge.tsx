import type { PropsWithChildren } from 'react';

type StatusTone = 'neutral' | 'success' | 'warning' | 'error';

interface StatusBadgeProps extends PropsWithChildren {
  tone?: StatusTone;
}

export function StatusBadge({ tone = 'neutral', children }: StatusBadgeProps) {
  return <span className={`status-badge ${tone}`}>{children}</span>;
}
