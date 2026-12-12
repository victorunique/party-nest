import React, { useState } from 'react';
import {
  getNextRollCallStatus,
  summarizeRollCall
} from '../../core/roll-call/roll-call.engine';
import type { RollCallEntry, RollCallStatus, RollCallSummary } from '../../shared/types/rsvp.types';

interface RollCallVisualMeta {
  readonly label: string;
  readonly nextLabel: string;
  readonly prefix: string;
  readonly className: string;
}

const STATUS_META: Readonly<Record<RollCallStatus, RollCallVisualMeta>> = {
  pending: {
    label: 'Pending',
    nextLabel: 'Checked In',
    prefix: '',
    className: 'border-slate-200 bg-white text-slate-800 hover:border-blue-400'
  },
  checked_in: {
    label: 'Checked In',
    nextLabel: 'Collected',
    prefix: '✓ ',
    className: 'border-emerald-400 bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
  },
  departed: {
    label: 'Collected',
    nextLabel: 'Pending',
    prefix: '↗ ',
    className: 'border-rose-400 bg-rose-100 text-rose-900 hover:bg-rose-200'
  }
};

function RollCallResetConfirmButtons(props: {
  readonly isResetting: boolean;
  readonly onConfirm: () => Promise<void>;
  readonly onCancel: () => void;
}): React.ReactElement {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        data-testid="roll-call-reset-confirm-btn"
        disabled={props.isResetting}
        onClick={props.onConfirm}
        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
      >
        {props.isResetting ? 'Resetting...' : 'Confirm Reset'}
      </button>
      <button
        type="button"
        onClick={props.onCancel}
        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-700"
      >
        Cancel
      </button>
    </div>
  );
}

function RollCallResetControl(props: {
  readonly hasActiveStatuses: boolean;
  readonly isResetting: boolean;
  readonly onResetAll: () => Promise<void>;
}): React.ReactElement | null {
  const [confirming, setConfirming] = useState(false);

  if (!props.hasActiveStatuses) return null;
  if (confirming) {
    return (
      <RollCallResetConfirmButtons
        isResetting={props.isResetting}
        onConfirm={async () => { await props.onResetAll(); setConfirming(false); }}
        onCancel={() => setConfirming(false)}
      />
    );
  }
  return (
    <button
      type="button"
      data-testid="roll-call-reset-btn"
      onClick={() => setConfirming(true)}
      className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-800 hover:bg-blue-100"
    >
      Reset
    </button>
  );
}

function RollCallHeader(props: {
  readonly summary: RollCallSummary;
  readonly isResetting: boolean;
  readonly onResetAll: () => Promise<void>;
}): React.ReactElement {
  const { summary } = props;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <p className="text-xs font-bold uppercase text-blue-900">
          Confirmed Children Roll-Call ({summary.total})
        </p>
        <p data-testid="roll-call-counts" className="mt-0.5 text-xs font-semibold text-blue-800/80">
          {summary.checkedIn} Checked In · {summary.departed} Collected · {summary.pending} Pending
        </p>
      </div>
      <RollCallResetControl
        hasActiveStatuses={summary.checkedIn > 0 || summary.departed > 0}
        isResetting={props.isResetting}
        onResetAll={props.onResetAll}
      />
    </div>
  );
}

function RollCallLegend(): React.ReactElement {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-600">
      <span>Tap a name to cycle:</span>
      <span className="inline-flex items-center gap-1">
        <span className="h-2.5 w-2.5 rounded-full border border-slate-300 bg-white" />
        Pending
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="h-2.5 w-2.5 rounded-full border border-emerald-400 bg-emerald-200" />
        Checked In
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="h-2.5 w-2.5 rounded-full border border-rose-400 bg-rose-200" />
        Collected
      </span>
    </div>
  );
}

function RollCallChildPill(props: {
  readonly entry: RollCallEntry;
  readonly onClick: () => void;
}): React.ReactElement {
  const meta = STATUS_META[props.entry.status];
  return (
    <button
      type="button"
      data-testid={`roll-call-pill-${props.entry.key}`}
      data-status={props.entry.status}
      aria-label={`${props.entry.displayName} (Parent: ${props.entry.parentName}) - ${meta.label}. Tap to mark ${meta.nextLabel}.`}
      title={`Parent: ${props.entry.parentName} · Tap to mark ${meta.nextLabel}`}
      onClick={props.onClick}
      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold shadow-2xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${meta.className}`}
    >
      {meta.prefix}{props.entry.displayName}
    </button>
  );
}

function useRollCallActions(
  onToggleStatus: (entry: RollCallEntry, nextStatus: RollCallStatus) => Promise<void>,
  onResetAll: () => Promise<void>
): {
  readonly error: string | null;
  readonly isResetting: boolean;
  readonly handleToggle: (entry: RollCallEntry) => Promise<void>;
  readonly handleReset: () => Promise<void>;
} {
  const [error, setError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const handleToggle = async (entry: RollCallEntry): Promise<void> => {
    setError(null);
    try { await onToggleStatus(entry, getNextRollCallStatus(entry.status)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to update roll-call status.'); }
  };

  const handleReset = async (): Promise<void> => {
    setError(null);
    setIsResetting(true);
    try { await onResetAll(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to reset roll-call.'); }
    finally { setIsResetting(false); }
  };

  return { error, isResetting, handleToggle, handleReset };
}

export function ConfirmedChildrenRollCall(props: {
  readonly entries: readonly RollCallEntry[];
  readonly onToggleStatus: (entry: RollCallEntry, nextStatus: RollCallStatus) => Promise<void>;
  readonly onResetAll: () => Promise<void>;
}): React.ReactElement | null {
  const { error, isResetting, handleToggle, handleReset } = useRollCallActions(
    props.onToggleStatus,
    props.onResetAll
  );

  if (props.entries.length === 0) return null;
  const summary = summarizeRollCall(props.entries);

  return (
    <div data-testid="confirmed-children-roll-call" className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
      <RollCallHeader summary={summary} isResetting={isResetting} onResetAll={handleReset} />
      <RollCallLegend />
      {error && <p role="alert" className="mt-2 text-xs font-bold text-rose-700">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {props.entries.map((entry) => (
          <RollCallChildPill key={entry.key} entry={entry} onClick={() => void handleToggle(entry)} />
        ))}
      </div>
    </div>
  );
}
