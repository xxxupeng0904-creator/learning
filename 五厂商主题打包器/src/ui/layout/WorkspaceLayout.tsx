import type { PropsWithChildren, ReactNode } from 'react';

interface WorkspaceLayoutProps extends PropsWithChildren {
  leftRail: ReactNode;
  rightRail: ReactNode;
}

export function WorkspaceLayout({ leftRail, rightRail, children }: WorkspaceLayoutProps) {
  return (
    <div className="workspace-shell">
      <aside className="workspace-rail left">{leftRail}</aside>
      <main className="workspace-main">{children}</main>
      <aside className="workspace-rail right">{rightRail}</aside>
    </div>
  );
}
