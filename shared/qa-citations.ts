/**
 * Regulatory citation catalog for every QA clock/check (spec §8, corpus-
 * validated). Shared by backend (consequence assignment) and frontend
 * (CitationPopover) as `@shared/qa-citations`. Browser-safe literals only.
 * Do NOT reuse prototype citation strings — see spec §9 corrections.
 */

import type { ConsequenceLane } from './qa.js';

export const QA_CLOCK_IDS = [
  'noe_filing',
  'notr_filing',
  'gip_daily_justification',
  'hope_review_correct',
  'idg_review',
  'hope_admission',
  'hope_huv1',
  'hope_huv2',
  'hope_discharge',
  'sfv',
  'hope_iqies_submission',
  'hqrp_threshold',
  'adr_response',
  'physician_signature',
  'cti_complete',
  'oasis_completion',
  'oasis_iqies_submission',
  'patient_rights',
  'aide_supervision',
  'hvldl',
] as const;

export type QaClockId = (typeof QA_CLOCK_IDS)[number];

export interface QaCitation {
  lane: ConsequenceLane;
  /** Human-readable window/rule summary shown in the UI. */
  window: string;
  citation: string;
}

export const QA_CITATIONS: Record<QaClockId, QaCitation> = {
  noe_filing: {
    lane: 'payment',
    window:
      'Submitted AND accepted within 5 calendar days of the election date; late → provider-liable days until the day before acceptance (occurrence span 77)',
    citation: '42 CFR §418.24; MCPM Ch. 11 §20.1.1',
  },
  notr_filing: {
    lane: 'payment',
    window:
      '5 calendar days from discharge/revocation; a final claim substitutes only if filed within the same 5 days',
    citation: 'MCPM Ch. 11 §20.1.1',
  },
  gip_daily_justification: {
    lane: 'payment',
    window:
      'Justification documented each day; GIP must end when symptoms stabilize; unjustified days repriced 0656 → 0651',
    citation: '42 CFR §418.302(b)(4); MBPM Ch. 9 §40.1.5; MCPM Ch. 11 §100.2; NHPCO GIP Guide',
  },
  hope_review_correct: {
    lane: 'apu',
    window: 'Quarters close on the 16th of Feb/May/Aug/Oct (Q1 → ~Aug 16)',
    citation: 'CMS Review & Correct guidance; HOPE FAQs Q32',
  },
  idg_review: {
    lane: 'survey',
    window: 'Plan-of-care review no less frequently than every 15 calendar days (ceiling)',
    citation: '42 CFR §418.56(d); SOM App. M L552',
  },
  hope_admission: {
    lane: 'apu',
    window: 'Within 5 calendar days of election (election date = Day 0)',
    citation: 'HOPE Guidance Manual v1.02; 42 CFR §418.54',
  },
  hope_huv1: {
    lane: 'apu',
    window: 'Days 6–15; HUVs are RN-only',
    citation: 'HOPE Guidance Manual v1.02 Table 1',
  },
  hope_huv2: {
    lane: 'apu',
    window: 'Days 16–30; HUVs are RN-only',
    citation: 'HOPE Guidance Manual v1.02 Table 1',
  },
  hope_discharge: {
    lane: 'apu',
    window: 'At discharge (any A2115 reason)',
    citation: 'HOPE Guidance Manual v1.02; 42 CFR §418.104(e)',
  },
  sfv: {
    lane: 'apu',
    window:
      'In-person within 2 calendar days when any J2051A–H = 2 or 3 at Admission/HUV; ≤3 per stay; LPN/LVN may conduct',
    citation: 'HOPE Guidance Manual §1.3.3',
  },
  hope_iqies_submission: {
    lane: 'apu',
    window:
      'Submitted AND accepted within 30 days of the event date (A0220/Z0350/A0270), not record completion',
    citation: 'HOPE Guidance Manual Ch. 3 §3.3.2',
  },
  hqrp_threshold: {
    lane: 'apu',
    window: '≥90% of records timely or a 4-point APU cut; pay-for-reporting — never a claim hold',
    citation: '42 CFR §418.312(j)',
  },
  adr_response: {
    lane: 'payment',
    window: '45 days (MAC/RAC/SMRC/CERT); 30 days (UPIC); miss → denial (CARC 50/RARC M127)',
    citation: '42 CFR §§405.903/.929/.930; PIM Ch. 3 §3.2.3.2',
  },
  physician_signature: {
    lane: 'payment',
    window:
      'POC + all orders signed before the final claim per 30-day period; aging tiers are agency policy (customer SOP: 2 business days)',
    citation: 'MBPM Ch. 7 §§30.2.5.B/30.2.6; 42 CFR §424.22',
  },
  cti_complete: {
    lane: 'payment',
    window:
      'Certification signed AND physician narrative present before billing; recert per benefit period (90/90/60s); F2F from the 3rd period',
    citation: '42 CFR §418.22 (narrative: §418.22(b)(3))',
  },
  oasis_completion: {
    lane: 'survey',
    window: 'SOC ≤5d (SOC = Day 0) · ROC ≤2d · Recert days 56–60 · Transfer/Death/Discharge ≤2d',
    citation: 'OASIS-E2 Manual Table 1.2; 42 CFR §484.55',
  },
  oasis_iqies_submission: {
    lane: 'survey',
    window: 'Within 30 days of M0090 (G372; HH QRP penalty 2 points)',
    citation: '42 CFR §484.45(a)',
  },
  patient_rights: {
    lane: 'survey',
    window:
      'HH: written notice in advance of care, signature on file, oral by end of 2nd skilled visit; hospice: signature per §418.52(a)(3)',
    citation: '42 CFR §484.50(a)(4) (G408–G422); §418.52(a)(3) (L504)',
  },
  aide_supervision: {
    lane: 'survey',
    window: 'Supervisory visit every 14 days',
    citation: '42 CFR §484.80(h)',
  },
  hvldl: {
    lane: 'apu',
    window:
      'RN or MSW non-telephonic visits on ≥2 of the final 3 days of life; routine-home-care days only; exclusions → na',
    citation: 'HVLDL claims-based measure (RN: rev 055x + G0299; MSW: rev 056x + G0155)',
  },
};
