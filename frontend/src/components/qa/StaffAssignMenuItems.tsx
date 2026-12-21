import { DropdownMenuItem, DropdownMenuSeparator } from '@lumena/ui';

import type { StaffAssignMenuItemsProps } from '@/types/qa-ownership';

/**
 * Shared dropdown body for routing QA work to a reviewer: one item per staff
 * member plus a trailing Unassign. The caller owns the trigger, the mutation,
 * and the toast — this is purely the menu contents.
 */
export function StaffAssignMenuItems({
  staff,
  onAssign,
  allowUnassign = true,
}: StaffAssignMenuItemsProps) {
  return (
    <>
      {staff.map((member) => (
        <DropdownMenuItem
          key={member.id}
          className="text-xs"
          onSelect={() => onAssign(member.id, member.displayName)}
        >
          {member.displayName}
        </DropdownMenuItem>
      ))}
      {allowUnassign ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-xs text-muted-foreground"
            onSelect={() => onAssign(null)}
          >
            Unassign
          </DropdownMenuItem>
        </>
      ) : null}
    </>
  );
}
