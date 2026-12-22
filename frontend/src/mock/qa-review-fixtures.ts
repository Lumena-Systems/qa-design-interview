import type { QaCenterTask } from '@/types';
import type { QaDocumentType } from '@shared/qa-center';
import { resubmittedReviewCases, type ReviewSection } from './resubmitted-review-cases';
import { correctionReviewCases, createCorrectionRequest, initialFeedbackCases } from './correction-review-cases';

export const DEMO_REVIEWER_IDS = ['EMPADMIN02', 'EMPADMIN01', 'EMPADMIN03', 'EMPADMIN04'];

export function seedReviewQueue(tasks: QaCenterTask[]): QaCenterTask[] {
  const hospicePatients = new Set(tasks.filter((task) => task.documentType === 'hope' || task.resourceId.startsWith('hosp-')).map((task) => task.referralId));
  return tasks.map((task, index) => {
    const revision = resubmittedReviewCases[task.id];
    const correction = correctionReviewCases[task.id];
    const ageDays = revision ? index % 2 : Math.max((index * 7 % 19) + (task.status === 'approved' ? 5 : 0), correction ? correction.waitingDays + 1 : 0);
    const submitted = new Date();
    submitted.setDate(submitted.getDate() - ageDays);
    if (ageDays === 0) submitted.setMinutes(submitted.getMinutes() - (index % 90));
    else submitted.setHours(8 + (index % 9), (index * 11) % 60, 0, 0);
    const serviceLine = hospicePatients.has(task.referralId) ? 'Hospice' : 'Home health';
    const branchIndex = Array.from(task.referralId).reduce((total, character) => total + character.charCodeAt(0), 0) % 3;
    const branchName = ['Central', 'North', 'West'][branchIndex];
    const assessment = task.documentType === 'oasis' || task.documentType === 'hope' || task.documentType === 'plan-of-care';
    const reviewTarget = assessment ? 'Assessment review' : task.documentType === 'order' ? 'Order review' : 'Routine QA';
    const due = new Date(submitted);
    due.setDate(due.getDate() + (assessment ? 3 : task.documentType === 'order' ? 5 : 24));
    if (task.id === 'qa-oasis-oasis-demo-qa-edits' || task.id === 'qa-order-priya-demo-ord-returned') {
      due.setTime(Date.now());
    }
    const returnedAt = new Date();
    if (correction) returnedAt.setDate(returnedAt.getDate() - correction.waitingDays);
    const clinicianName = task.clinicianName === 'Jane Coordinator' ? 'Lee, Jennifer RN' : task.clinicianName;
    const correctionRequest = correction && !revision ? createCorrectionRequest({ clinicianName }, correction.messages, returnedAt) : undefined;
    const row: QaCenterTask = {
      ...task,
      clinicianName,
      branchName,
      serviceLine,
      careTeam: `${branchName} ${serviceLine}`,
      reviewTarget,
      reviewDueAt: task.status === 'approved' ? undefined : due.toISOString(),
      ...(revision ? { status: 'resubmitted' as const, previousReview: { request: revision.request, response: revision.response, returnedAt: new Date(submitted.getTime() - 86400000).toISOString() } } : {}),
      patientName: task.patientName.trim(),
      eventDate: submitted.toISOString(),
      ageDays,
      assignedTo: index % 7 === 0 ? undefined : DEMO_REVIEWER_IDS[index % DEMO_REVIEWER_IDS.length],
      ...(correctionRequest ? { status: 'returned' as const, correctionRequest, returnReason: correctionRequest.messages.join('\n') } : {}),
    };
    const feedback = initialFeedbackCases[row.id];
    if (feedback && row.status === 'pending') {
      const document = reviewDocument(row);
      row.draftChangeRequests = [
        ...document.findings.filter((finding) => feedback.findingIds.includes(finding.id)).map((finding) => ({ id: finding.id, findingId: finding.id, message: finding.evidence })),
        ...feedback.manual.map((message, index) => ({ id: `manual-${index}`, message })),
      ];
    }
    return row;
  });
}

interface ReviewFinding {
  id: string;
  title: string;
  evidence: string;
  severity?: 'High' | 'Medium' | 'Low';
  evidenceRefs?: { section: string; field: string }[];
  relatedDocumentIds?: string[];
  passed: boolean;
}
interface ReviewDocument {
  sections: ReviewSection[];
  previousSections?: ReviewSection[];
  findings: ReviewFinding[];
}

const examples: Record<QaDocumentType, { section: string; fields: [string, string][]; concern: [string, string] }> = {
  'visit-note': { section: 'Clinical assessment', fields: [['Patient report', 'Reports increased shortness of breath with activity and fatigue.'], ['Interventions', 'Reviewed prescribed medications and reinforced pacing and rest breaks.'], ['Response to care', 'Patient verbalized understanding.'], ['Plan for next visit', 'Continue current plan of care.']], concern: ['Plan of care reflects change in condition', 'The narrative describes increased shortness of breath, but the plan does not describe reassessment or follow-up.'] },
  'order': { section: 'Order details', fields: [['Order type', 'Interim physician order'], ['Instruction', 'Skilled nursing twice weekly for four weeks.'], ['Received by', 'Documenting clinician'], ['Physician signature', 'Pending verification']], concern: ['Physician authorization is documented', 'The order lists treatment instructions but the authorizing signature has not been verified.'] },
  'oasis': { section: 'Assessment responses', fields: [['Functional mobility', 'Requires assistance for transfers.'], ['Medication management', 'Patient reports caregiver manages medications.'], ['Emergency plan reviewed with patient or caregiver', 'No'], ['Discharge planning', 'Continue therapy and reassess functional goals.']], concern: ['Emergency plan review needs follow-up', 'The assessment records No. Review the emergency plan with the patient or caregiver and document the outcome or the reason and planned follow-up.'] },
  'hope': { section: 'HOPE assessment', fields: [['Symptom impact', 'Moderate dyspnea reported.'], ['Pain screening', 'Pain present; patient rates pain 5/10.'], ['Follow-up plan', 'Discuss symptom management with care team.']], concern: ['Symptom follow-up documented', 'The assessment records moderate symptoms but does not specify when follow-up will occur.'] },
  'plan-of-care': { section: 'Care plan', fields: [['Primary focus', 'Symptom management and functional support.'], ['Visit frequency', 'Skilled nursing twice weekly.'], ['Goal', 'Patient remains comfortable at home.'], ['Interventions', 'Assess symptoms and educate caregiver.']], concern: ['Measurable goals support care plan', 'The comfort goal does not identify how progress will be measured.'] },
  'chart-audit': { section: 'Chart documents', fields: [['Admission documentation', 'Admission assessment present.'], ['Plan of care', 'Current plan available.'], ['Certification', 'Certification on file; signature verification pending.']], concern: ['Certification signature verified', 'The certification is on file but the signature verification remains outstanding.'] },
};

export function reviewDocument(task: QaCenterTask): ReviewDocument {
  let example = examples[task.documentType];
  if (task.documentType === 'visit-note' && task.taskLabel.includes('PT')) {
    example = { section: 'Therapy assessment', fields: [['Mobility', 'Ambulated 40 feet with rolling walker and contact guard.'], ['Interventions', 'Gait training and home exercise program reviewed.'], ['Response to treatment', 'Required three rest breaks.'], ['Progress toward goals', 'Progressing toward goals.']], concern: ['Progress toward mobility goals is measurable', 'The note describes today’s distance without comparing it to baseline or the documented goal.'] };
  } else if (task.documentType === 'visit-note' && task.taskLabel.includes('MSW')) {
    example = { section: 'Psychosocial assessment', fields: [['Caregiver report', 'Caregiver reports fatigue and difficulty arranging respite support.'], ['Interventions', 'Reviewed available community resources.'], ['Plan', 'Follow up with caregiver.']], concern: ['Caregiver support follow-up is specific', 'The caregiver identifies a respite need, but the plan does not identify a referral or follow-up date.'] };
  }
  if (task.id === 'qa-order-hh-ord-brown-lasix') {
    example = { section: 'Medication order', fields: [['Medication', 'Furosemide'], ['Dose and frequency', '20 mg orally once daily'], ['Reason', 'Fluid management per physician order'], ['Physician signature', 'Verified']], concern: ['Medication order is complete', 'The medication, dose, frequency and signature are present.'] };
  } else if (task.id === 'qa-order-hosp-ord-baker-titrate') {
    example = { section: 'Medication order', fields: [['Order type', 'Supplemental comfort medication order'], ['Instructions', 'Adjusted comfort medication per provider direction for symptom control.'], ['Follow-up', 'Assess and document symptom response at next nursing visit.'], ['Physician signature', 'Pending verification']], concern: ['Physician authorization is documented', 'The updated comfort medication order is awaiting signature verification.'] };
  }
  const revision = resubmittedReviewCases[task.id];
  const clinicalSections = revision?.sections ?? [
    { title: example.section, fields: example.fields.map(([label, value]) => ({ label, value })) },
  ];
  const additionalFindings: ReviewFinding[] = [];
  if (!revision && task.documentType === 'visit-note' && task.taskLabel.includes('RN')) {
    clinicalSections.unshift({ title: 'Vitals and symptoms', fields: [
      { label: 'Temperature', value: '98.2 °F' }, { label: 'Pulse', value: '84 bpm' },
      { label: 'Respiratory rate', value: '24/min' }, { label: 'Oxygen saturation', value: '92% on room air' },
      { label: 'Pain assessment', value: 'Patient reports pain 4/10.' },
    ] });
    clinicalSections.push({ title: 'Medication and safety', fields: [
      { label: 'Medication changes', value: 'Caregiver reports a new medication, name and dose not recorded.' },
      { label: 'Fall risk', value: 'Uses walker with assistance.' },
      { label: 'Education', value: 'Discussed fall precautions and caregiver support.' },
    ] }, { title: 'Care coordination', fields: [
      { label: 'Provider contact', value: 'Not documented' }, { label: 'Care team notification', value: 'Will update at next team meeting.' },
      { label: 'Caregiver present', value: 'Yes' },
    ] });
    additionalFindings.push(
      { id: 'medication', title: 'Medication reconciliation incomplete', evidence: 'A recently added medication is mentioned without its name or dose. Confirm the active medication list and documentation.', severity: 'High', passed: false, evidenceRefs: [{ section: 'Medication and safety', field: 'Medication changes' }] },
      { id: 'provider', title: 'Change in condition follow-up', evidence: 'Respiratory symptoms increased and the note does not establish whether the responsible practitioner was notified.', severity: 'High', passed: false, evidenceRefs: [{ section: 'Vitals and symptoms', field: 'Respiratory rate' }, { section: 'Care coordination', field: 'Provider contact' }] },
      { id: 'pain', title: 'Pain response not reassessed', evidence: 'A pain score is recorded, although no follow-up score or response is recorded.', severity: 'Medium', passed: false, evidenceRefs: [{ section: 'Vitals and symptoms', field: 'Pain assessment' }, { section: 'Clinical assessment', field: 'Response to care' }] },
      { id: 'education', title: 'Caregiver education documentation', evidence: 'Education is described, but how the caregiver demonstrated understanding is unclear.', severity: 'Low', passed: false, evidenceRefs: [{ section: 'Medication and safety', field: 'Education' }] },
    );
  }
  if (task.id === 'qa-hope-priya-demo-hope-adm') {
    additionalFindings.push({
      id: 'related-symptoms', title: 'Symptom follow-up across the care record', severity: 'High', passed: false,
      evidence: 'Moderate symptoms are reported on the HOPE assessment. Review the supplemental comfort medication order and the subsequent visit note to confirm whether the symptoms were reassessed and documented.',
      evidenceRefs: [{ section: 'HOPE assessment', field: 'Symptom impact' }, { section: 'HOPE assessment', field: 'Follow-up plan' }],
      relatedDocumentIds: ['qa-order-hosp-ord-baker-titrate', 'qa-visit-note-4f59e7e3-0f20-4037-9669-dc64c4f869cb'],
    }, {
      id: 'pain-reassessment', title: 'Pain follow-up documented', severity: 'Medium', passed: false,
      evidence: 'Pain is rated 5/10 on the assessment. The response to any intervention and a follow-up pain score are not documented.',
      evidenceRefs: [{ section: 'HOPE assessment', field: 'Pain screening' }, { section: 'HOPE assessment', field: 'Follow-up plan' }],
    });
  }
  if (task.id === 'qa-visit-note-c522fbe0-02e3-40f7-9468-da5e51e8ccd9') {
    additionalFindings.push({
      id: 'plan-context', title: 'Plan of care and medication orders', severity: 'High', passed: false,
      evidence: 'The note describes increased dyspnea and a medication change. Review the current plan of care and the supplemental medication order to determine whether the care plan reflects the change.',
      relatedDocumentIds: ['qa-poc-poc-001', 'qa-order-hh-ord-brown-lasix'],
      evidenceRefs: [{ section: 'Medication and safety', field: 'Medication changes' }, { section: 'Clinical assessment', field: 'Plan for next visit' }],
    });
  }
  return {
    previousSections: revision?.priorSections,
    sections: [
      { title: 'Encounter details', fields: [
        { label: 'Patient', value: task.patientName },
        { label: 'Document', value: task.taskLabel },
        { label: 'Submitted by', value: task.clinicianName ?? 'QA team' },
        { label: 'Date submitted', value: new Date(task.eventDate).toLocaleDateString('en-US') },
      ] },
      ...clinicalSections,
      { title: 'Authentication', fields: [{ label: 'Submitted by', value: task.clinicianName ?? 'QA team' }, { label: 'Document status', value: 'Submitted for quality review' }] },
    ],
    findings: [
      { id: 'clinical', title: revision ? 'Previously requested correction' : example.concern[0], evidence: revision ? revision.remainingConcern ?? 'The updated documentation contains the requested information.' : example.concern[1], severity: 'High', passed: Boolean((revision && !revision.remainingConcern) || task.id === 'qa-order-hh-ord-brown-lasix'), evidenceRefs: revision ? [] : [{ section: example.section, field: example.fields[example.fields.length - 1][0] }] },
      ...additionalFindings,
      { id: 'identity', title: 'Patient identity is present', evidence: `${task.patientName}${task.mrn ? ` · ${task.mrn}` : ''} is identified on the document.`, passed: true },
      { id: 'author', title: 'Document author is identified', evidence: `The document was submitted by ${task.clinicianName ?? 'the QA team'}.`, passed: true },
      { id: 'completeness', title: 'Required sections are present', evidence: 'The document contains the required sections for this artifact type.', passed: true },
    ],
  };
}
