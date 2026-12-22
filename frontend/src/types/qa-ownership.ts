import type { ComplianceOwner, ComplianceRow } from '@shared/qa-compliance';

import type { Staff } from './staff';

export interface EscalateDeadlineDialogProps {
  row: ComplianceRow | null;
  onClose: () => void;
}

export interface EscalateDeadlineInput {
  deadlineKey: string;
  ownerStaffId: string;
  reason: string;
}

export interface AssignQaTaskInput {
  taskId: string;
  /** Staff.id, or null to clear the routing. */
  assignedTo: string | null;
}

export interface QaTaskAssigneeMenuProps {
  taskId: string;
  prominent?: boolean;
  /** Staff.id of the current reviewer, if routed. */
  assignedTo?: string;
}

export interface DeadlineOwnerMenuProps {
  row: ComplianceRow;
  owner: ComplianceOwner;
}

export interface StaffAssignMenuItemsProps {
  staff: Staff[];
  /** null clears the routing; displayName accompanies a staff id for toasts. */
  onAssign: (assignedTo: string | null, displayName?: string) => void;
  /** Hide the Unassign item where a person is always required (default true). */
  allowUnassign?: boolean;
}
