import { toast } from 'sonner';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  cn,
} from '@lumena/ui';

import { apiErrorData, useAssignQaTask, useStaff } from '@/api';
import type { QaTaskAssigneeMenuProps } from '@/types/qa-ownership';
import { DEMO_REVIEWER_IDS } from '@/mock/qa-review-fixtures';
import { StaffAssignMenuItems } from './StaffAssignMenuItems';

/**
 * Per-row assignee control for the QA Center worklist: the trigger shows the
 * current reviewer (or "Assign…"), the menu routes the task to any active
 * staff member or clears the routing.
 */
export function QaTaskAssigneeMenu({ taskId, assignedTo, prominent = false }: QaTaskAssigneeMenuProps) {
  const { data: staff = [] } = useStaff({ active: true });
  const assignTask = useAssignQaTask();
  const current = staff.find((member) => member.id === assignedTo);

  function handleAssign(nextAssignedTo: string | null, displayName?: string) {
    assignTask.mutate(
      { taskId, assignedTo: nextAssignedTo },
      {
        onSuccess: () => {
          toast.success(nextAssignedTo ? `Assigned to ${displayName}` : 'Unassigned');
        },
        onError: (error) => {
          toast.error(
            apiErrorData<{ error?: string }>(error)?.error ??
              'Assignment failed — please retry.',
          );
        },
      },
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={prominent ? 'default' : 'ghost'}
          size="sm"
          className={cn(
            prominent ? 'h-8 text-xs' : 'h-6 px-1.5 text-xs font-normal',
            !current && !prominent && 'text-destructive',
          )}
          disabled={assignTask.isPending}
        >
          {assignTask.isPending ? 'Assigning…' : prominent ? (current ? `Reviewer: ${current.displayName}` : 'Assign reviewer') : current?.displayName ?? 'Assign…'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <StaffAssignMenuItems staff={staff.filter((member) => DEMO_REVIEWER_IDS.includes(member.id))} onAssign={handleAssign} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
