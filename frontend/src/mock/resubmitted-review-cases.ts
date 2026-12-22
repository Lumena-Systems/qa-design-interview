export interface ReviewSection {
  title: string;
  fields: { label: string; value: string }[];
}

type Field = [label: string, value: string];
function section(title: string, fields: Field[]): ReviewSection {
  return { title, fields: fields.map(([label, value]) => ({ label, value })) };
}

interface RevisionCase {
  request: string;
  response: string;
  sections: ReviewSection[];
  priorSections: ReviewSection[];
  remainingConcern?: string;
}

// The previous and revised document versions are available for the review workflow.
const woundSections = [
  section('Encounter', [['Visit type', 'Routine skilled nursing'], ['Reason for visit', 'Wound assessment and dressing change'], ['Caregiver present', 'Yes']]),
  section('Vital signs', [['Temperature', '98.4 °F'], ['Blood pressure', '122/76 mmHg'], ['Pulse', '78 bpm'], ['Respirations', '18/min']]),
  section('Wound assessment', [['Location', 'Left heel'], ['Wound type', 'Pressure injury'], ['Measurements', '1.6 × 1.2 × 0.2 cm'], ['Drainage', 'Scant serous'], ['Wound bed', 'Granulation tissue present'], ['Periwound', 'Intact; no erythema']]),
  section('Interventions', [['Dressing change', 'Completed per existing order.'], ['Education', 'Reviewed offloading and skin inspection with caregiver.'], ['Response to care', 'Patient tolerated care.']]),
  section('Next visit', [['Follow-up', 'Reassess wound size and drainage at next skilled nursing visit.'], ['Escalation', 'Notify care team if drainage increases or skin changes.']]),
];
const oasisSections = [
  section('Functional status', [['Transfers', 'Requires assistance for transfers.'], ['Ambulation', 'Uses rolling walker.'], ['Bathing', 'Caregiver assists.']]),
  section('Medication management', [['Medication administration', 'Caregiver prepares medications.'], ['Understanding', 'Patient and caregiver verbalized instructions.']]),
  section('Safety and emergency planning', [['Emergency plan reviewed with patient or caregiver', 'Yes'], ['Education provided', 'Reviewed emergency contacts and evacuation plan.'], ['Caregiver understanding', 'Caregiver correctly repeated emergency contact instructions.']]),
  section('Plan of care', [['Skilled nursing', 'Safety instruction and medication review.'], ['Follow-up', 'Reinforce emergency plan at next visit.']]),
];
const orderSections = [
  section('Order details', [['Order type', 'Interim physician order'], ['Effective date', 'Date of verbal order'], ['Instructions', 'Skilled nursing twice weekly for four weeks beginning next week.'], ['Reason', 'Wound assessment and dressing care.']]),
  section('Communication', [['Order received by', 'Documenting clinician'], ['Read-back completed', 'Yes'], ['Practitioner notified', 'Yes']]),
  section('Authorization', [['Ordering practitioner', 'Attending physician'], ['Physician signature', 'Pending verification']]),
];

function previousVersion(sections: ReviewSection[], changes: Record<string, string>): ReviewSection[] {
  return sections.map((item) => ({ ...item, fields: item.fields.map((field) => ({ ...field, value: changes[field.label] ?? field.value })) }));
}

export const resubmittedReviewCases: Record<string, RevisionCase> = {
  'qa-visit-note-cec305fe-69c5-42f3-ae55-6828dc0c5719': {
    request: 'Please document the wound dimensions and the plan for reassessment before returning the note.',
    response: 'Updated the wound assessment and follow-up plan.',
    sections: woundSections,
    priorSections: previousVersion(woundSections, { Measurements: 'Not documented', 'Follow-up': 'Continue current plan of care.' }),
  },
  'qa-oasis-oasis-demo-qa-edits': {
    request: 'Complete and document the emergency plan review with the patient or caregiver.',
    response: 'Reviewed the emergency plan with the caregiver and updated the assessment.',
    sections: oasisSections,
    priorSections: previousVersion(oasisSections, { 'Emergency plan reviewed with patient or caregiver': 'No', 'Education provided': 'Not documented', 'Caregiver understanding': 'Not assessed' }),
  },
  'qa-order-priya-demo-ord-returned': {
    request: 'Clarify the start date and duration of the new visit frequency and obtain the physician signature.',
    response: 'Updated the visit frequency instructions.',
    sections: orderSections,
    priorSections: previousVersion(orderSections, { Instructions: 'Skilled nursing twice weekly.' }),
    remainingConcern: 'The revised order includes a start and duration, but physician signature verification remains outstanding.',
  },
};
