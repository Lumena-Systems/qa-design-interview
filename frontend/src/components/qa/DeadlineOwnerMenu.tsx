import { toast } from 'sonner';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@lumena/ui';

import { apiErrorData, useEscalateDeadline, useStaff } from '@/api';
import type { DeadlineOwnerMenuProps } from '@/types/qa-ownership';
import { StaffAssignMenuItems } from './StaffAssignMenuItems';

/** Reason recorded on the ComplianceDri row for inline (no-dialog) reassigns. */
const INLINE_REASSIGN_REASON = 'Reassigned from QA dashboard';

/**
 * Inline owner control for a compliance deadline — same assignee pattern as
 * the QA Center worklist. Picking a person writes a ComplianceDri escalation
 * with a stock reason; the Escalate dialog remains the path for a custom one.
 * No Unassign: the one-name rule means a deadline always has an owner.
 */
export function DeadlineOwnerMenu({ row, owner }: DeadlineOwnerMenuProps) {
  const { data: staff = [] } = useStaff({ active: true });
  const escalate = useEscalateDeadline();

  function handleAssign(ownerStaffId: string | null, displayName?: string) {
    if (ownerStaffId === null) return;
    escalate.mutate(
      { deadlineKey: row.id, ownerStaffId, reason: INLINE_REASSIGN_REASON },
      {
        onSuccess: () => {
          toast.success(`Owner set to ${displayName}`);
        },
        onError: (error) => {
          toast.error(
            apiErrorData<{ error?: string }>(error)?.error ??
              'Reassignment failed — please retry.',
          );
        },
      },
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-1.5 text-xs font-normal"
          disabled={escalate.isPending}
        >
          {escalate.isPending ? (
            'Assigning…'
          ) : (
            <>
              {owner.name}
              {owner.role === 'escalated' ? (
                <span className="ml-1 font-medium text-primary">↑</span>
              ) : null}
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <StaffAssignMenuItems staff={staff} onAssign={handleAssign} allowUnassign={false} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
