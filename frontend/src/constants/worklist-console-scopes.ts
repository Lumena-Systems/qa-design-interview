/** Zustand keys for {@link useWorklistConsoleState} — survives drill-in navigation + Back. */
export const WORKLIST_CONSOLE_SCOPES = {
  attachments: 'clinical-attachments',
  authorizations: 'authorizations',
  charges: 'billing-charges',
  claimManagement: 'billing-claim-management',
  accountsReceivable: 'billing-ar',
  noa: 'billing-noa',
  claimsNoa: 'billing-claims-noa',
  hospiceClaim: 'billing-hospice-claim',
  hospiceNoe: 'billing-hospice-noe',
  clinicalHotbox: 'clinical-hotbox',
  f2f: 'clinical-f2f',
  hope: 'clinical-hope',
  oasis: 'clinical-oasis',
  orders: 'clinical-orders',
  pcrAudit: 'clinical-pcr-audit',
  periods: 'clinical-periods',
  poc: 'clinical-poc',
  qaCompliance: 'qa-compliance',
  qaRecon: 'qa-recon',
  qaCenter: 'qa-center',
  myDocuments: 'my-documents',
  myPatients: 'my-patients',
  visitNoteCosign: 'clinical-visit-note-cosign',
  facilities: 'admin-facilities',
  physicians: 'admin-physicians',
  patientsIndex: 'patients-index',
  referrals: 'referrals',
  reports: 'reports',
} as const;

export function patientWorklistScope(base: string, patientId: string): string {
  return `${base}:${patientId}`;
}
