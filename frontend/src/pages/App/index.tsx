import { ClipboardCheck, Gauge, ListChecks, PanelLeft } from 'lucide-react';
import { useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { PageHeaderProvider, usePageHeaderValue } from '@/components/ehr/PageHeaderProvider';
import { EhrPageHeaderDisplay } from '@/components/ehr/EhrPageHeaderDisplay';
import { EhrThemeToggle } from '@/components/ehr/EhrThemeToggle';
import { QaCenterConsole } from './clinical/qa-center/QaCenterConsole';
import { QaDashboardPage } from './qa/QaDashboardPage';
import { ComplianceConsole } from './qa/ComplianceConsole';
import { HopeReconciliationConsole } from './qa/HopeReconciliationConsole';
import { QaReportsConsole } from './qa/QaReportsConsole';
import { SurveyBinderPage } from './qa/SurveyBinderPage';
import CheckCatalogPage from './qa/check-catalog/CheckCatalogPage';
import CheckDetailPage from './qa/check-catalog/CheckDetailPage';
import { StaticQaResultPage } from './qa/review/StaticQaResultPage';

const links = [
  { title: 'QA Dashboard', path: '/app/qa', icon: Gauge },
  { title: 'Checks', path: '/app/qa/check-catalog', icon: ListChecks },
  { title: 'QA Center', path: '/app/clinical/qa', icon: ClipboardCheck },
];

function Header() {
  const header = usePageHeaderValue();
  return <header className="flex min-h-16 items-center gap-3 px-5 py-2">
    {header && <EhrPageHeaderDisplay {...header} />}
    <EhrThemeToggle />
    <span className="hidden text-sm text-muted-foreground lg:inline">Jane Coordinator</span>
  </header>;
}

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  return <PageHeaderProvider>
    <div className="flex h-screen bg-muted/50">
      <aside className={collapsed ? 'w-14' : 'w-56'}>
        <div className="flex h-16 items-center justify-between px-4">
          {!collapsed && <strong>Lumena</strong>}
          <button aria-label="Toggle sidebar" onClick={() => setCollapsed(!collapsed)}><PanelLeft size={17} /></button>
        </div>
        <nav className="px-2" aria-label="Quality assurance">
          {!collapsed && <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Quality assurance</p>}
          {links.map(({ title, path, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/app/qa'} aria-label={title} title={title}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:text-foreground">
              <Icon className="size-4 shrink-0" />{!collapsed && title}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <Header />
        <div className="min-h-0 flex-1 overflow-auto">
          <Routes>
            <Route path="clinical/qa" element={<QaCenterConsole />} />
            <Route path="qa" element={<QaDashboardPage />} />
            <Route path="qa/compliance" element={<ComplianceConsole />} />
            <Route path="qa/reports" element={<QaReportsConsole />} />
            <Route path="qa/reconciliation" element={<HopeReconciliationConsole />} />
            <Route path="qa/binder" element={<SurveyBinderPage />} />
            <Route path="qa/check-catalog" element={<CheckCatalogPage />} />
            <Route path="qa/check-catalog/:checkId" element={<CheckDetailPage />} />
            <Route path="qa/results/:noteId" element={<StaticQaResultPage />} />
            <Route path="*" element={<Navigate to="/app/qa" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  </PageHeaderProvider>;
}
