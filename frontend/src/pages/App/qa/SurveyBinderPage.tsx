import { FolderArchive } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@lumena/ui';
import type { BinderCensusRow, BinderIdgRow, BinderQapiEntry } from '@shared/qa-binder';

import { useBinderSnapshot, useBinderSnapshots, useCreateBinderSnapshot, useSurveyBinder } from '@/api';
import { Breadcrumbs } from '@/components/ehr/Breadcrumbs';
import { PageHeader } from '@/components/ehr/PageHeader';
import { useNavigationBreadcrumbs } from '@/hooks/useNavigationBreadcrumbs';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { WorklistConsoleBody } from '../clinical/shared/WorklistConsoleBody';
import { WorklistTable, type WorklistColumn } from '../clinical/shared/WorklistTable';

const censusColumns: WorklistColumn<BinderCensusRow>[] = [
  {
    key: 'patient',
    label: 'Patient',
    render: (row) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.patientName}</span>
        <span className="text-xs text-muted-foreground">{row.patientMrn}</span>
      </div>
    ),
  },
  { key: 'branch', label: 'Branch', render: (row) => <span className="text-sm">{row.branch}</span> },
  {
    key: 'loc',
    label: 'Level of care',
    render: (row) => (
      <span className={`text-sm font-medium ${row.levelOfCare === 'GIP' ? 'text-purple-700' : ''}`}>
        {row.levelOfCare}
      </span>
    ),
  },
  {
    key: 'period',
    label: 'Benefit period',
    className: 'text-right',
    render: (row) => <span className="text-sm tabular-nums">{row.benefitPeriodNumber ?? '—'}</span>,
  },
  { key: 'election', label: 'Election', render: (row) => <span className="text-sm">{row.electionDate}</span> },
];

const idgColumns: WorklistColumn<BinderIdgRow>[] = [
  { key: 'patient', label: 'Patient', render: (row) => <span className="font-medium">{row.patientName}</span> },
  {
    key: 'last',
    label: 'Last reviewed',
    render: (row) => <span className="text-sm">{row.lastReviewedAt}</span>,
  },
  { key: 'next', label: 'Next due', render: (row) => <span className="text-sm">{row.nextDueAt}</span> },
];

const qapiColumns: WorklistColumn<BinderQapiEntry>[] = [
  {
    key: 'when',
    label: 'When',
    render: (row) => <span className="text-sm">{row.occurredAt.slice(0, 16).replace('T', ' ')}</span>,
  },
  {
    key: 'actor',
    label: 'Actor',
    render: (row) => <span className="text-sm">{row.actorName ?? row.actorUserId}</span>,
  },
  { key: 'action', label: 'Action', render: (row) => <span className="text-sm capitalize">{row.action}</span> },
  {
    key: 'resource',
    label: 'Resource',
    render: (row) => (
      <span className="text-sm">
        {row.resourceType} · {row.resourceId}
      </span>
    ),
  },
];

const BINDER_SECTIONS = [
  { id: 'binder-census', label: 'Census' },
  { id: 'binder-idg', label: 'IDG reviews' },
  { id: 'binder-qapi', label: 'QAPI activity' },
  { id: 'binder-snapshots', label: 'Saved snapshots' },
] as const;

function jumpToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function SurveyBinderPage() {
  useRegisterBreadcrumb('Survey-Readiness Binder');
  const breadcrumbs = useNavigationBreadcrumbs('Survey-Readiness Binder');
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | undefined>(undefined);
  const live = useSurveyBinder();
  const stored = useBinderSnapshot(selectedSnapshotId);
  const { data: snapshots = [], isError: snapshotsError } = useBinderSnapshots();
  const createSnapshot = useCreateBinderSnapshot();

  const binder = selectedSnapshotId ? stored.data : live.data;
  const isLoading = selectedSnapshotId ? stored.isLoading : live.isLoading;
  const isError = (selectedSnapshotId ? stored.isError : live.isError) || snapshotsError;
  const selectedSnapshot = snapshots.find((snapshot) => snapshot.id === selectedSnapshotId);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        icon={FolderArchive}
        title="Survey-Readiness Binder"
        subtitle="SOM Appendix M entrance-conference list — census with LOC, IDG minutes, QAPI activity"
        leading={<Breadcrumbs crumbs={breadcrumbs} hideCurrentLabel />}
      />

      {/* Slim toolbar row — "Save snapshot" right-aligned; hidden in snapshot mode. */}
      {selectedSnapshotId ? null : (
        <div className="flex items-center justify-end border-b px-6 py-2">
          <Button
            size="sm"
            disabled={createSnapshot.isPending}
            onClick={() => createSnapshot.mutate()}
          >
            Save snapshot
          </Button>
        </div>
      )}

      <WorklistConsoleBody
        isLoading={isLoading}
        errorMessage={isError ? "Couldn't load the binder — its contents are unavailable. Retry shortly." : null}
      >
        <div className="space-y-6">
          {createSnapshot.isError ? (
            <p className="text-xs text-destructive">Snapshot save failed — please try again.</p>
          ) : null}
          {selectedSnapshotId ? (
            // Selecting a snapshot swaps the content above the click point —
            // the mode change needs a banner, not just a header toggle.
            <div className="flex items-center justify-between gap-3 rounded-lg border border-warning-muted bg-warning-muted px-4 py-2.5 text-sm text-warning-muted-foreground">
              <span>
                Viewing saved snapshot
                {selectedSnapshot
                  ? ` from ${selectedSnapshot.generatedAt.slice(0, 16).replace('T', ' ')} by ${selectedSnapshot.generatedBy}`
                  : ''}{' '}
                — immutable, exactly as saved.
              </span>
              <Button variant="outline" size="sm" onClick={() => setSelectedSnapshotId(undefined)}>
                Back to live view
              </Button>
            </div>
          ) : null}
          <nav className="flex items-center gap-1 text-xs text-muted-foreground" aria-label="Binder sections">
            {BINDER_SECTIONS.map((section, index) => (
              <span key={section.id} className="flex items-center gap-1">
                {index > 0 ? <span aria-hidden>·</span> : null}
                <button
                  type="button"
                  className="rounded px-1.5 py-0.5 hover:bg-muted hover:text-foreground"
                  onClick={() => jumpToSection(section.id)}
                >
                  {section.label}
                </button>
              </span>
            ))}
          </nav>
          {binder ? (
            <>
              <p className="text-sm text-muted-foreground">
                {selectedSnapshotId ? 'Snapshot generated' : 'Live view generated'} at{' '}
                {binder.generatedAt.slice(0, 16).replace('T', ' ')} · {binder.auditSummary.openAudits}{' '}
                open audits · {binder.auditSummary.signedOffLast90Days} signed off in 90 days ·{' '}
                {binder.auditSummary.openHighFindings} open high findings
              </p>
              <section id="binder-census">
                <h2 className="mb-2 text-sm font-medium text-muted-foreground">
                  Census ({binder.census.length})
                </h2>
                <WorklistTable
                  columns={censusColumns}
                  rows={binder.census}
                  getId={(row) => row.referralId}
                  emptyMessage="No active census"
                />
              </section>
              <section id="binder-idg">
                <h2 className="mb-2 text-sm font-medium text-muted-foreground">
                  IDG reviews ({binder.idgReviews.length})
                </h2>
                <WorklistTable
                  columns={idgColumns}
                  rows={binder.idgReviews}
                  getId={(row) => row.referralId}
                  emptyMessage="No IDG reviews on file"
                />
              </section>
              <section id="binder-qapi">
                <h2 className="mb-2 text-sm font-medium text-muted-foreground">
                  QAPI activity (last {binder.qapiActivity.length})
                </h2>
                <WorklistTable
                  columns={qapiColumns}
                  rows={binder.qapiActivity}
                  getId={(row) => `${row.occurredAt}-${row.resourceId}-${row.action}`}
                  emptyMessage="No QA activity recorded"
                />
              </section>
            </>
          ) : null}
          <section id="binder-snapshots">
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">
              Saved snapshots ({snapshots.length})
            </h2>
            {snapshots.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                None yet — "Save snapshot" preserves exactly what you'd hand a surveyor.
              </p>
            ) : (
              <ul className="space-y-1">
                {snapshots.map((snapshot) => (
                  <li key={snapshot.id}>
                    <button
                      type="button"
                      className={`w-full rounded-lg border px-4 py-2 text-left text-sm hover:bg-muted ${
                        snapshot.id === selectedSnapshotId ? 'border-primary bg-muted' : ''
                      }`}
                      onClick={() => setSelectedSnapshotId(snapshot.id)}
                    >
                      {snapshot.generatedAt.slice(0, 16).replace('T', ' ')} · {snapshot.generatedBy}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </WorklistConsoleBody>
    </div>
  );
}
