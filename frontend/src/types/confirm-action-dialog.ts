import type { ReactNode } from 'react';

export interface ConfirmActionDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  /** Render the confirm button in the destructive variant (void / cancel). */
  destructive?: boolean;
  /** Disable both buttons while the mutation is in flight. */
  busy?: boolean;
  /** Disable only the confirm button (e.g. a required reason is still empty). */
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /**
   * Extra body content rendered between the description and the footer — the
   * patient-identity line and any fields the action needs (e.g. a hold reason).
   */
  children?: ReactNode;
}
