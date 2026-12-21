/**
 * Medicare Secondary Payer (MSP) types — the single cross-package definition
 * shared by the backend and the frontend (the frontend imports them as
 * `@shared/msp-type`; see the `shared-constants` rule).
 *
 * MSP is the reason Medicare pays second. Each value embeds its UB-04 value
 * code (the `MSP_TYPE_VALUE_CODES` map), reported on the MSP claim alongside the
 * primary payer's payment amount (HCHB "Common MSP Codes"). There is no Prisma
 * enum — MSP type is referral payor-source data — but both tiers agree on the
 * set, so it lives here. Keep this module browser-safe (literals + pure helpers
 * only) so the frontend can bundle it; derive option labels in the frontend.
 */

export const MSP_TYPE_VALUES = [
  '12-WorkingAged',
  '13-ESRD',
  '14-NoFault',
  '15-WorkersComp',
  '16-OtherGovernment',
  '41-BlackLung',
  '43-Disability',
  '47-Liability',
] as const;

export type MspType = (typeof MSP_TYPE_VALUES)[number];

/** UB-04 value code carried on the MSP claim, keyed by MSP type. */
export const MSP_TYPE_VALUE_CODES: Record<MspType, string> = {
  '12-WorkingAged': '12',
  '13-ESRD': '13',
  '14-NoFault': '14',
  '15-WorkersComp': '15',
  '16-OtherGovernment': '16',
  '41-BlackLung': '41',
  '43-Disability': '43',
  '47-Liability': '47',
};

/** The UB-04 value code for an MSP type (empty string when not recognised). */
export function mspTypeValueCode(mspType: MspType): string {
  return MSP_TYPE_VALUE_CODES[mspType] ?? '';
}
