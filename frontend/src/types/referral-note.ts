export interface ReferralNote {
  id: string;
  content: string;
  author: string;
  createdAt: string;
}

export interface ReferralNotesPanelProps {
  referralId: string;
  notes: ReferralNote[];
}
