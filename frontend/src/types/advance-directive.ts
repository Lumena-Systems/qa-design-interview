/**
 * Advance Directive — structured record (not a status enum).
 *
 * Modelled after legacy home-health mobile apps and WellSky / Kinnser referral forms, which all
 * capture a *typed* directive (DNR, Living Will, POA, MOLST/POLST, surrogate)
 * with location, contact info, and content notes — never a binary "Yes/No/Not
 * Asked" enum. The type drives clinical-safety UI (e.g. DNR chart badge) and
 * cannot be reduced without losing information the field clinician needs at
 * the point of care.
 *
 * Regulatory anchor: 42 CFR §484.50(c)(7) (CoP — Patient Rights, advance
 * directive policy) and the Patient Self-Determination Act (Pub. L. 101-508).
 * This is *not* an OASIS item.
 */
export type AdvanceDirectiveType =
  | 'DNR_Out_of_Hospital'
  | 'Living_Will'
  | 'Healthcare_POA'
  | 'POLST_MOLST'
  | 'Surrogate_Decision_Maker'
  | 'Other';

export interface AdvanceDirective {
  /**
   * Whether a directive is on file. When false, all other fields are ignored
   * and the patient is treated as having no AD; coordinators may also use this
   * to record "asked, declined to provide".
   */
  onFile: boolean;
  /**
   * Whether the patient/representative was asked. Required for §484.50
   * compliance: the agency must offer the AD conversation even when the
   * patient declines to provide one.
   */
  asked: boolean;
  type?: AdvanceDirectiveType;
  /** Where the physical/digital document lives (e.g. "REFRIGERATOR", "EHR upload"). */
  location?: string;
  contactName?: string;
  contactPhone?: string;
  /** Short free-text summary of directive contents (e.g. "NO RESUSCITATION"). */
  contents?: string;
}

/** Display label for each AdvanceDirectiveType. Pure metadata, safe in client bundle. */
export const ADVANCE_DIRECTIVE_TYPE_LABEL: Record<AdvanceDirectiveType, string> = {
  DNR_Out_of_Hospital: 'DNR — Out of Hospital',
  Living_Will: 'Living Will',
  Healthcare_POA: 'Healthcare Power of Attorney',
  POLST_MOLST: 'POLST / MOLST',
  Surrogate_Decision_Maker: 'Surrogate Decision Maker',
  Other: 'Other',
};

/**
 * Types that trigger the chart-wide DNR safety indicator. POLST/MOLST forms
 * also encode resuscitation preferences and are treated as DNR-equivalent for
 * the purposes of the chart badge — the badge prompts the clinician to read
 * the actual document before any code event.
 */
export const DNR_AD_TYPES: ReadonlySet<AdvanceDirectiveType> = new Set([
  'DNR_Out_of_Hospital',
  'POLST_MOLST',
]);

export function isDnrOnFile(ad: AdvanceDirective | undefined): boolean {
  if (!ad?.onFile || !ad.type) return false;
  return DNR_AD_TYPES.has(ad.type);
}
