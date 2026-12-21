// Visit type and credential are the single cross-package source of truth in
// @shared/visit (mirrors backend/src/types/visit.ts); only the display label
// map below is frontend-local.
import type { Credential, VisitType } from '@shared/visit';

export type { Credential, VisitType };

export const VISIT_TYPE_LABELS: Record<VisitType, string> = {
  SOC: 'Start of Care',
  ROC: 'Resumption of Care',
  Recert: 'Recertification',
  PRN: 'PRN',
  'SN-Visit': 'SN Visit',
  'PT-Eval': 'PT Evaluation',
  'PT-Visit': 'PT Visit',
  'PT-Discharge': 'PT Discharge',
  'OT-Eval': 'OT Evaluation',
  'OT-Visit': 'OT Visit',
  'ST-Eval': 'ST Evaluation',
  'ST-Visit': 'ST Visit',
  'HHA-Visit': 'HHA Visit',
  'MSW-Visit': 'MSW Visit',
  Discharge: 'Discharge',
  Transfer: 'Transfer',
  NVA: 'Non-Visit Activity',
};
