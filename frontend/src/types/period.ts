import type { PeriodFrequency } from './period-frequency';

// 'soc' = Start of Care (first period); 'recert' = recertification (subsequent
// period). ROC/Transfer/Discharge are events within a period, not period types.
// Persisted on the wire as 'initial' | 'recert'; mapped to 'soc' in api.ts.
export type PeriodType = 'soc' | 'recert';
export type PeriodStatus = 'active' | 'completed' | 'discharged' | 'inactive';

export interface Period {
  id: string;
  referralId: string;
  episodeNumber: number;
  type: PeriodType;
  /** ISO date (YYYY-MM-DD), day 1 of the certification period. */
  startDate: string;
  /** ISO date, startDate + 59 days (60-day certification period). */
  endDate: string;
  status: PeriodStatus;
  planOfCareId?: string;
  frequencies: PeriodFrequency[];
  nonAdmitReason?: string;
  dischargeDate?: string;
  createdAt: string;
  updatedAt: string;
}
