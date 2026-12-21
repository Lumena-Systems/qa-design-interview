/**
 * Audit value sets — the single cross-package definition shared by the backend
 * and the frontend (the frontend imports them as `@shared/audit`; see the
 * `shared-constants` rule).
 *
 * Mirror the Prisma `AuditAction` / `AuditOutcome` enums
 * (backend/data-model/schema/_enums.prisma), which are the system source of
 * truth for the append-only audit log (HIPAA §164.312(b) / SOC 2 CC7). `cosign`
 * is an internal agency cosign (e.g. RN cosign of a verbal order taken by an
 * LVN), distinct from `sign` (the principal signature). Keep this module
 * browser-safe (literals only) so the frontend can bundle it.
 */
export const AUDIT_ACTION_VALUES = [
  'read',
  'create',
  'update',
  'delete',
  'sign',
  'cosign',
  'void',
  'lock',
  'export',
  'route',
  'archive',
] as const;

export type AuditAction = (typeof AUDIT_ACTION_VALUES)[number];

export const AUDIT_OUTCOME_VALUES = ['success', 'denied', 'error'] as const;

export type AuditOutcome = (typeof AUDIT_OUTCOME_VALUES)[number];
