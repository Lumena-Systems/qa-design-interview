import type { QaCorrectionRequest, QaCenterTask } from '@/types/qa-center';

interface CorrectionCase {
  waitingDays: number;
  messages: string[];
}

export const correctionReviewCases: Record<string, CorrectionCase> = {
  'qa-hope-2abd3a16-2d23-4a9c-b075-fad48a428e91': {
    waitingDays: 6,
    messages: ['Please add the symptom follow-up date and confirm who will reassess the patient.', 'Document the clinical response to the reported pain.'],
  },
  'qa-oasis-priya-demo-oasis-recert': {
    waitingDays: 4,
    messages: ['Complete the emergency plan review field.', 'Please document the follow-up plan with the caregiver.'],
  },
  'qa-oasis-priya-demo-oasis-qaedits': {
    waitingDays: 9,
    messages: ['The emergency plan review is missing. Please complete the review and document the caregiver’s understanding.'],
  },
  'qa-order-6cd7ab77-a8d0-46c7-af8d-d7ad0d6f0017': {
    waitingDays: 1,
    messages: ['Confirm the ordering physician’s authorization and document the signature.'],
  },
  'qa-order-hh-ord-jacksonw-titrate': {
    waitingDays: 5,
    messages: ['Please clarify the signed order and verify physician authorization.'],
  },
  'qa-order-hh-ord-allen-wound': {
    waitingDays: 0,
    messages: ['Obtain and document the physician’s signature.'],
  },
  'qa-visit-note-911debc2-6c05-4474-a474-4c069871f8cd': {
    waitingDays: 3,
    messages: ['Clarify the response to interventions and the follow-up plan.'],
  },
  'qa-visit-note-4f59e7e3-0f20-4037-9669-dc64c4f869cb': {
    waitingDays: 7,
    messages: ['Document how the change in condition was communicated to the care team.', 'Clarify the plan to reassess shortness of breath.'],
  },
  'qa-visit-note-53ae33b0-dc7e-48f0-a5e5-0cd56b76cd7b': {
    waitingDays: 1,
    messages: ['Document when the patient will be reassessed for worsening symptoms.'],
  },
  'qa-visit-note-1a95b3b5-bace-4f51-a549-ed91250a0953': {
    waitingDays: 8,
    messages: ['Please complete the medication reconciliation and add the missing medication name and dose.', 'Clarify which symptoms prompted the change in the care plan.'],
  },
  'qa-visit-note-99bb3889-f301-4e44-add1-4105a0077a32': {
    waitingDays: 0,
    messages: ['Clarify the caregiver’s understanding of the education provided.'],
  },
};

export const initialFeedbackCases: Record<string, { findingIds: string[]; manual: string[] }> = {
  'qa-hope-priya-demo-hope-adm': {
    findingIds: ['clinical', 'related-symptoms'],
    manual: ['Please clarify when the symptoms will be reassessed.'],
  },
  'qa-visit-note-c522fbe0-02e3-40f7-9468-da5e51e8ccd9': {
    findingIds: ['clinical', 'provider', 'plan-context'],
    manual: ['Please clarify the follow-up for shortness of breath.', 'Update the care plan if needed.'],
  },
};

export function createCorrectionRequest(task: Pick<QaCenterTask, 'clinicianName'>, messages: string[], returnedAt = new Date(), summary?: string): QaCorrectionRequest {
  const responseDueAt = new Date(returnedAt);
  responseDueAt.setDate(responseDueAt.getDate() + 2);
  return {
    returnedAt: returnedAt.toISOString(),
    responseDueAt: responseDueAt.toISOString(),
    sentBy: 'Foster, Robin',
    sentTo: task.clinicianName || 'Care team',
    messages,
    summary,
  };
}
