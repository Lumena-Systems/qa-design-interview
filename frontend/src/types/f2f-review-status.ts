export type F2FReviewStatusCode =
  | 'co-signature-collected'
  | 'co-signature-needed'
  | 'insufficient-documentation'
  | 'not-required'
  | 'not-reviewed'
  | 'review-complete';

export interface F2FReviewStatusMeta {
  code: F2FReviewStatusCode;
  /** HCHB description column */
  label: string;
  allowsBilling: 'Y' | 'N';
}

/** HCHB Face-to-Face Review Status lookup (Allow Billing column). */
export const F2F_REVIEW_STATUS_OPTIONS: F2FReviewStatusMeta[] = [
  {
    code: 'co-signature-collected',
    label: 'Co-Signature Collected',
    allowsBilling: 'Y',
  },
  {
    code: 'not-required',
    label: 'Not Required',
    allowsBilling: 'Y',
  },
  {
    code: 'review-complete',
    label: 'Review Complete',
    allowsBilling: 'Y',
  },
  {
    code: 'co-signature-needed',
    label: 'Co-Signature Needed',
    allowsBilling: 'N',
  },
  {
    code: 'insufficient-documentation',
    label: 'Insufficient Documentation',
    allowsBilling: 'N',
  },
  {
    code: 'not-reviewed',
    label: 'Not Reviewed',
    allowsBilling: 'N',
  },
];
