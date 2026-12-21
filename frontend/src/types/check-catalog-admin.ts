import type { CheckRunnerType } from '@shared/qa-check-catalog';

export interface CreateCheckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialType?: CheckRunnerType;
}
