import React from 'react';

export interface DynamicNameListInputProps {
  readonly idPrefix: string;
  readonly label: string;
  readonly badgeText?: string;
  readonly names: readonly string[];
  readonly minItems: number;
  readonly maxItems: number;
  readonly addButtonLabel: string;
  readonly placeholderPrefix: string;
  readonly error?: string;
  readonly onChange: (updated: readonly string[]) => void;
}

function NameRowItem(props: {
  readonly id: string;
  readonly index: number;
  readonly value: string;
  readonly canRemove: boolean;
  readonly placeholder: string;
  readonly onUpdate: (val: string) => void;
  readonly onRemove: () => void;
}): React.ReactElement {
  const label = `${props.placeholder} ${props.index + 1}`;
  return (
    <div className="flex items-center gap-2">
      <input
        id={props.id} type="text" value={props.value} maxLength={50}
        aria-label={label} placeholder={`${props.placeholder} #${props.index + 1}`}
        onChange={(e) => props.onUpdate(e.target.value)}
        className="w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
      />
      {props.canRemove && (
        <button type="button" onClick={props.onRemove} aria-label={`Remove ${label}`} className="shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100">
          Remove
        </button>
      )}
    </div>
  );
}

function NameListHeader(props: {
  readonly idPrefix: string;
  readonly label: string;
  readonly badgeText?: string;
}): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-1">
      <label htmlFor={`${props.idPrefix}-0`} className="text-sm font-semibold text-slate-800">{props.label}</label>
      {props.badgeText && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">{props.badgeText}</span>}
    </div>
  );
}

export function DynamicNameListInput(props: DynamicNameListInputProps): React.ReactElement {
  const updateAt = (idx: number, val: string): void => {
    const next = [...props.names];
    next[idx] = val;
    props.onChange(next);
  };
  const removeAt = (idx: number): void => props.onChange(props.names.filter((_, i) => i !== idx));
  const addRow = (): void => { if (props.names.length < props.maxItems) props.onChange([...props.names, '']); };

  return (
    <div className="space-y-2">
      <NameListHeader idPrefix={props.idPrefix} label={props.label} badgeText={props.badgeText} />
      <div className="space-y-2">
        {props.names.map((val, idx) => (
          <NameRowItem
            key={`${props.idPrefix}-${idx}`} id={`${props.idPrefix}-${idx}`} index={idx} value={val}
            canRemove={props.names.length > props.minItems} placeholder={props.placeholderPrefix}
            onUpdate={(v) => updateAt(idx, v)} onRemove={() => removeAt(idx)}
          />
        ))}
      </div>
      {props.names.length < props.maxItems && (
        <button type="button" onClick={addRow} className="inline-flex items-center rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
          {props.addButtonLabel}
        </button>
      )}
      {props.error && <p role="alert" className="text-sm font-medium text-rose-600">{props.error}</p>}
    </div>
  );
}
