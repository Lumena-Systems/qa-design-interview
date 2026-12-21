import { useState } from 'react';
import { toast } from 'sonner';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@lumena/ui';

import { apiErrorData, useEscalateDeadline, useStaff } from '@/api';
import type { EscalateDeadlineDialogProps } from '@/types/qa-ownership';

/**
 * Compliance console escalation dialog — reassigns a deadline's Owner (DRI)
 * to another staff member with a required reason. The previous owner stays
 * in the row's escalation history and the change is audited server-side.
 */
export function EscalateDeadlineDialog({ row, onClose }: EscalateDeadlineDialogProps) {
  const [staffId, setStaffId] = useState('');
  const [reason, setReason] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: staff = [] } = useStaff({ active: true });
  const escalate = useEscalateDeadline();

  const ready = staffId !== '' && reason.trim().length > 0;

  function resetAndClose() {
    setStaffId('');
    setReason('');
    setServerError(null);
    onClose();
  }

  function handleSubmit() {
    if (!row || !ready) return;
    setServerError(null);
    escalate.mutate(
      { deadlineKey: row.id, ownerStaffId: staffId, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success('Deadline escalated — the new owner now carries it.');
          resetAndClose();
        },
        onError: (error) => {
          const data = apiErrorData<{ error?: string }>(error);
          setServerError(data?.error ?? error.message);
        },
      },
    );
  }

  return (
    <Dialog
      open={row !== null}
      onOpenChange={(open) => {
        if (!open) resetAndClose();
      }}
    >
      {row ? (
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold">
              Escalate {row.requirement}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escalating hands this deadline to a new owner — they become the one person
              responsible, and {row.owner.name} stays in the escalation history.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="escalate-owner" className="text-xs">
              New owner
            </Label>
            <Select value={staffId} onValueChange={setStaffId}>
              <SelectTrigger id="escalate-owner" className="h-8 text-xs">
                <SelectValue placeholder="Select staff member…" />
              </SelectTrigger>
              <SelectContent>
                {staff.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="escalate-reason" className="text-xs">
              Reason for escalation
            </Label>
            <Textarea
              id="escalate-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Case manager out this week; NOE deadline cannot wait"
              className="min-h-[70px] text-xs"
            />
          </div>

          {serverError ? <p className="text-xs text-red-700">{serverError}</p> : null}

          <DialogFooter>
            <Button size="sm" variant="outline" onClick={resetAndClose}>
              Cancel
            </Button>
            <Button size="sm" disabled={!ready || escalate.isPending} onClick={handleSubmit}>
              {escalate.isPending ? 'Escalating…' : 'Escalate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
