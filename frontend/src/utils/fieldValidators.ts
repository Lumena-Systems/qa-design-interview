import { z } from 'zod';

/**
 * Shared Zod field validators. Intake (`referralSchemas`) and the patient
 * master-record edit dialogs (`patientRecordEditSchemas`) validate the same
 * fields, so the regexes and messages live here once — a single source of truth
 * keeps the two surfaces from drifting.
 */

/** ISO calendar date, YYYY-MM-DD. */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date (YYYY-MM-DD)');

export const isoDateOptional = isoDate.optional().or(z.literal(''));

/** US phone, accepting common separators and an optional +1 prefix. Area code
 * parens must be matched (both or neither) — `(\d{3}\)` and `\d{3}` are the two
 * allowed forms, so `(123` / `123)` are rejected. */
export const usPhone = z
  .string()
  .regex(
    /^(\+1[\s.-]?)?(\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}$/,
    'Enter a valid US phone number',
  );

export const usPhoneOptional = usPhone.optional().or(z.literal(''));

/** US ZIP, 5-digit or ZIP+4. */
export const usZip = z
  .string()
  .regex(/^\d{5}(-\d{4})?$/, 'Enter a valid ZIP code (XXXXX or XXXXX-XXXX)');

export const usZipOptional = usZip.optional().or(z.literal(''));

/** Email, trimmed before checking so trailing whitespace never fails the rule. */
export const email = z.string().trim().email('Enter a valid email');

export const emailOptional = email.optional().or(z.literal(''));

/**
 * CMS MBI alphabetic positions exclude B I L O S Z (they read as digits). One
 * definition, consumed by both this validator and the `formatMbi` keystroke mask
 * (`fieldFormat.ts`) so the accepted character set never drifts between them.
 */
export const MBI_ALPHA_CHARS = 'ACDEFGHJKMNPQRTUVWXY';

const MBI_ALPHA = `[${MBI_ALPHA_CHARS}]`;
const MBI_ALPHANUM = `[${MBI_ALPHA_CHARS}\\d]`;
const MBI_PATTERN = new RegExp(
  `^[1-9]${MBI_ALPHA}${MBI_ALPHANUM}\\d${MBI_ALPHA}${MBI_ALPHANUM}\\d${MBI_ALPHA}{2}\\d{2}$`,
);

/**
 * CMS Medicare Beneficiary Identifier. 11 characters in CMS format, accepting the
 * dashed display form (`1EG4-TE5-MK72`) by stripping dashes first. The single
 * definition both intake and Payor Sources validate against — see the
 * shared-constants rule.
 */
export const mbi = z
  .string()
  // Store the canonical 11-character form. The display mask groups it as
  // 1EG4-TE5-MK72, but per CMS the dashes are display-only and must never reach
  // the wire (EDI 837, eligibility lookups), so strip them before validating —
  // a `.superRefine()` would validate the stripped form yet still store the
  // dashed string.
  .transform((value) => value.replace(/-/g, '').toUpperCase())
  .superRefine((clean, ctx) => {
    // No empty-string bypass: the required `mbi` must reject a blank value (a
    // blank MBI yields an unbillable Medicare claim). The optional surface allows
    // blank via `mbiOptional`'s `.or(z.literal(''))` wrapper, not here.
    if (!MBI_PATTERN.test(clean)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'MBI must be 11 characters in CMS format (e.g. 1EG4-TE5-MK72)',
      });
    }
  });

export const mbiOptional = mbi.optional().or(z.literal(''));

/**
 * SSN: accept any layout the user types — `123456789`, `123-45-6789`,
 * `12345-6789`, or with stray spaces — as long as it reduces to 9 digits.
 * Persist with `normalizeSsn` so the stored value is always canonical.
 */
export const usSsn = z
  .string()
  .refine((value) => digitsOf(value).length === 9, 'Enter a 9-digit SSN (e.g. 123-45-6789)');

/** Optional SSN: blank leaves the value on file untouched. */
export const usSsnOptional = usSsn.optional().or(z.literal(''));

/** Strip every non-digit character. Shared by the SSN validator and the
 * `fieldFormat` masks so the two never drift. */
export function digitsOf(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Reduce a typed SSN to canonical `XXX-XX-XXXX`. Returns the trimmed input
 * unchanged when it isn't 9 digits, so validation surfaces the error rather than
 * silently storing a mangled value.
 */
export function normalizeSsn(raw: string): string {
  const digits = digitsOf(raw);
  if (digits.length !== 9) return raw.trim();
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}
