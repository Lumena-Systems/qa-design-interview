import type { ClinicalTaskType } from '@/types';

export const CLINICAL_TASK_TYPE_OPTIONS: ReadonlyArray<{
  id: ClinicalTaskType;
  label: string;
}> = [
  { id: 'f2f-pending', label: 'F2F' },
  { id: 'docs-pending', label: 'Packet' },
  { id: 'poc-pending', label: 'POC' },
  { id: 'oasis-qa', label: 'OASIS' },
  { id: 'order-rn-cosign', label: 'RN Cosign' },
  { id: 'order-pending', label: 'MD Signature' },
  { id: 'visit-note-cosign', label: 'Note Cosign' },
  { id: 'recert-due', label: 'Recert' },
  { id: 'visit-unassigned', label: 'Unassigned' },
  { id: 'visits-behind-plan', label: 'Behind' },
  { id: 'attachment-unrouted', label: 'Unrouted' },
  { id: 'allergy-reconcile', label: 'Allergy' },
  { id: 'advance-directive', label: 'Adv. Directive' },
];

// ── Task category grouping ───────────────────────────────────────────────────
// The 13 task types cluster into 3 work categories that match how users
// triage their queue ("show me everything that needs a signature"). The
// console filter exposes categories; the predicate expands each category
// back to its constituent task types.

export type ClinicalTaskCategory = 'documentation' | 'signatures' | 'visits';

export const CLINICAL_TASK_CATEGORY_LABEL: Record<ClinicalTaskCategory, string> = {
  documentation: 'Documentation & Compliance',
  signatures: 'Signatures & Approvals',
  visits: 'Visits & Scheduling',
};

export const CLINICAL_TASK_CATEGORY_TYPES: Record<ClinicalTaskCategory, ClinicalTaskType[]> = {
  documentation: [
    'f2f-pending',
    'docs-pending',
    'attachment-unrouted',
    'allergy-reconcile',
    'advance-directive',
  ],
  signatures: [
    'poc-pending',
    'order-rn-cosign',
    'order-pending',
    'visit-note-cosign',
    'oasis-qa',
    'oasis-qa-edits',
    'oasis-lock',
    'oasis-export',
  ],
  visits: ['recert-due', 'visit-unassigned', 'visits-behind-plan'],
};

export const CLINICAL_TASK_CATEGORY_OPTIONS: ReadonlyArray<{
  id: ClinicalTaskCategory;
  label: string;
}> = (Object.keys(CLINICAL_TASK_CATEGORY_LABEL) as ClinicalTaskCategory[]).map((c) => ({
  id: c,
  label: CLINICAL_TASK_CATEGORY_LABEL[c],
}));

/** Expand a set of selected categories into the union of their task types. */
export function taskTypesForCategories(
  categories: ClinicalTaskCategory[],
): ClinicalTaskType[] {
  const set = new Set<ClinicalTaskType>();
  for (const c of categories) for (const t of CLINICAL_TASK_CATEGORY_TYPES[c]) set.add(t);
  return [...set];
}
