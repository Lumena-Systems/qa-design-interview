/**
 * Allergy Profile — required intake-clinical content per Wellsky / Kinnser /
 * HCHB / Axxess. Drives medication-reconciliation interaction checks (in those
 * EHRs the table is wired to MediSpan); we model the data shape and leave the
 * drug-DB integration to a later release.
 *
 * NKA semantics matter: the *absence* of allergies in the table means "not
 * asked", not "no known allergies". A coordinator must explicitly check the
 * NKA boxes per category to record that the question was asked and the answer
 * was none — this is a clinical-safety distinction (see Wellsky Allergy
 * Profile screen capture, NKA Food / Drug / Latex / Environmental row).
 */
export type AllergyCategory = 'Food' | 'Drug' | 'Latex' | 'Environmental';

export const ALLERGY_CATEGORIES: readonly AllergyCategory[] = [
  'Food',
  'Drug',
  'Latex',
  'Environmental',
] as const;

export interface Allergy {
  id: string;
  /** Free text until the MediSpan integration lands. */
  substance: string;
  category: AllergyCategory;
  /** Observed reaction (e.g. "rash", "anaphylaxis"). */
  reaction: string;
  severity?: 'Mild' | 'Moderate' | 'Severe';
  /**
   * When the substance isn't in the (future) MediSpan reference list, the
   * entry is treated as informational only — no interaction checks fire.
   */
  notInDrugDb?: boolean;
}
