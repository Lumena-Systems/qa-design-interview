import { useState } from 'react';

import { Button } from '@lumena/ui';

import { useUpsertCheckOverride, type CalibrationRubric } from '@/api';
import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import { recommendedGatePolicy } from '@shared/qa-recommendation';

import { FAIL_MODES, FailModeControl, failModeBody, rowFailMode, type FailMode } from './check-fail-mode';

/**
 * The check's enforcement editor: the single Off / Advisory / Hold claim knob
 * plus a calibration-aware recommendation. Rendered full-width on the check
 * detail page. `onDone` is optional — when provided (e.g. a closeable container)
 * a Cancel button appears and fires after save; the detail page omits it and
 * simply stays put.
 */
export function CheckOverrideForm({
  orgId,
  row,
  rubric,
  onDone,
}: {
  orgId: string;
  row: EffectiveCheckRow;
  rubric?: CalibrationRubric | null;
  onDone?: () => void;
}) {
  const upsert = useUpsertCheckOverride(orgId);
  const [mode, setMode] = useState<FailMode>(() => rowFailMode(row));

  // Calibration-aware recommendation. The only configurable axis is what a failing
  // finding does (off / advisory / hold-claim); severity is fixed and there is no
  // shadow mode. The recommendation is advisory until the judge calibrates eligible.
  const calStatus = rubric?.latestRun?.status ?? null;
  const recommendedGate = recommendedGatePolicy(row.runnerType, row.gatePolicy, calStatus);
  const recommendedMode: FailMode = recommendedGate === 'advisory' ? 'advisory' : 'hold';
  const recommendedLabel = FAIL_MODES.find((m) => m.value === recommendedMode)?.label ?? '';
  const canSubmit = !upsert.isPending;

  function submit() {
    upsert.mutate({ id: row.id, body: failModeBody(row, mode) });
    onDone?.();
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold text-foreground">Enforcement</legend>
        <FailModeControl value={mode} onChange={setMode} />
        <span className="text-[11px] text-muted-foreground">
          Recommended: <span className="font-medium text-foreground">{recommendedLabel}</span>
        </span>
      </fieldset>

      <div className="flex items-center justify-end gap-2">
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={!canSubmit} loading={upsert.isPending}>
          Save
        </Button>
      </div>
    </form>
  );
}
