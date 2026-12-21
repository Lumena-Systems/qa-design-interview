/**
 * Initial Documentation Status — HCHB Clinical-tab workflow gate.
 *
 * Set by Clinical Management *after* Intake has entered the referral. Captured
 * verbatim from the HCHB Edit-Referral screen: "Initial Documentation Status:
 * NOT VERIFIED" with an Edit link. Blocks downstream scheduling of the SOC
 * visit until a Clinical Manager has reviewed the supporting documents
 * (referral packet, F2F, orders, eligibility).
 *
 * Intake users see this as read-only with an explanation; Clinical Management
 * users can update it. Authorisation is enforced at the API; here we model
 * only the value type.
 */
export type InitialDocumentationStatus =
  | 'NotVerified'
  | 'InReview'
  | 'Verified';

export const INITIAL_DOCUMENTATION_STATUS_LABEL: Record<InitialDocumentationStatus, string> = {
  NotVerified: 'Not verified',
  InReview: 'In review',
  Verified: 'Verified',
};
