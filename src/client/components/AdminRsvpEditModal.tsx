import React, { useState } from 'react';
import type {
  AdminRsvpUpsertDto,
  RsvpRecord,
  RsvpStatus,
  SiblingApprovalStatus
} from '../../shared/types/rsvp.types';
import { DynamicNameListInput } from './DynamicNameListInput';

export interface AdminRsvpModalProps {
  readonly initialRecord: RsvpRecord | null;
  readonly onSave: (dto: AdminRsvpUpsertDto) => Promise<void>;
  readonly onClose: () => void;
}

interface ModalFormState {
  readonly status: RsvpStatus;
  readonly setStatus: (v: RsvpStatus) => void;
  readonly invitedChildren: readonly string[];
  readonly setInvitedChildren: (v: readonly string[]) => void;
  readonly siblings: readonly string[];
  readonly setSiblings: (v: readonly string[]) => void;
  readonly siblingStatus: SiblingApprovalStatus;
  readonly setSiblingStatus: (v: SiblingApprovalStatus) => void;
  readonly parentName: string;
  readonly setParentName: (v: string) => void;
  readonly contact: string;
  readonly setContact: (v: string) => void;
  readonly message: string;
  readonly setMessage: (v: string) => void;
}

function SiblingApprovalSelect(props: {
  readonly value: SiblingApprovalStatus;
  readonly onChange: (val: SiblingApprovalStatus) => void;
}): React.ReactElement {
  return (
    <div>
      <label htmlFor="modal-sibling-status" className="block text-xs font-bold uppercase text-slate-600">Sibling Approval Status</label>
      <select
        id="modal-sibling-status" value={props.value}
        onChange={(e) => props.onChange(e.target.value as SiblingApprovalStatus)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
      >
        <option value="approved">Approved (Counts towards Confirmed Children)</option>
        <option value="pending">Pending Review</option>
        <option value="declined">Declined</option>
      </select>
    </div>
  );
}

function StatusSwitchButtons(props: { readonly status: RsvpStatus; readonly onChange: (s: RsvpStatus) => void }): React.ReactElement {
  const yesCls = props.status === 'attending' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700';
  const noCls = props.status === 'declined' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700';
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => props.onChange('attending')} className={`rounded-xl py-2.5 text-sm font-bold ${yesCls}`}>Attending</button>
      <button type="button" onClick={() => props.onChange('declined')} className={`rounded-xl py-2.5 text-sm font-bold ${noCls}`}>Declined</button>
    </div>
  );
}

function ContactAndNoteFields(props: {
  readonly parentName: string;
  readonly setParentName: (v: string) => void;
  readonly contact: string;
  readonly setContact: (v: string) => void;
  readonly message: string;
  readonly setMessage: (v: string) => void;
}): React.ReactElement {
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="modal-parent-name" className="block text-sm font-semibold text-slate-800">Parent / Guardian's Name *</label>
        <input id="modal-parent-name" type="text" value={props.parentName} onChange={(e) => props.setParentName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="modal-contact" className="block text-xs font-bold uppercase text-slate-600">Mobile Contact</label>
          <input id="modal-contact" type="text" value={props.contact} onChange={(e) => props.setContact(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="modal-message" className="block text-xs font-bold uppercase text-slate-600">Message / Note</label>
          <input id="modal-message" type="text" value={props.message} onChange={(e) => props.setMessage(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
      </div>
    </div>
  );
}

function ModalBodyForm({ st }: { readonly st: ModalFormState }): React.ReactElement {
  return (
    <div className="space-y-4">
      <StatusSwitchButtons status={st.status} onChange={st.setStatus} />
      <DynamicNameListInput
        idPrefix="modal-invited" label="Invited Child's First Name(s) *"
        names={st.invitedChildren} minItems={1} maxItems={5}
        addButtonLabel="+ Add another invited child" placeholderPrefix="Invited Child Name"
        onChange={st.setInvitedChildren}
      />
      {st.status === 'attending' && (
        <>
          <DynamicNameListInput
            idPrefix="modal-sibling" label="Accompanying Sibling(s)"
            names={st.siblings} minItems={0} maxItems={6}
            addButtonLabel="+ Add a sibling" placeholderPrefix="Sibling Name"
            onChange={st.setSiblings}
          />
          {st.siblings.length > 0 && <SiblingApprovalSelect value={st.siblingStatus} onChange={st.setSiblingStatus} />}
        </>
      )}
      <ContactAndNoteFields
        parentName={st.parentName} setParentName={st.setParentName}
        contact={st.contact} setContact={st.setContact}
        message={st.message} setMessage={st.setMessage}
      />
    </div>
  );
}

function resolveInitialSiblingStatus(rec: RsvpRecord | null): SiblingApprovalStatus {
  return rec && rec.siblingStatus !== 'none' ? rec.siblingStatus : 'approved';
}

function useModalFormState(rec: RsvpRecord | null): ModalFormState {
  const [status, setStatus] = useState<RsvpStatus>(rec ? rec.status : 'attending');
  const [invitedChildren, setInvitedChildren] = useState<readonly string[]>(rec ? rec.invitedChildren : ['']);
  const [siblings, setSiblings] = useState<readonly string[]>(rec ? rec.siblings : []);
  const [siblingStatus, setSiblingStatus] = useState<SiblingApprovalStatus>(() => resolveInitialSiblingStatus(rec));
  const [parentName, setParentName] = useState(rec ? rec.parentName : '');
  const [contact, setContact] = useState(rec?.contact ?? '');
  const [message, setMessage] = useState(rec?.message ?? '');
  return { status, setStatus, invitedChildren, setInvitedChildren, siblings, setSiblings, siblingStatus, setSiblingStatus, parentName, setParentName, contact, setContact, message, setMessage };
}

function buildModalSaveDto(st: ModalFormState): AdminRsvpUpsertDto {
  const activeSibs = st.status === 'attending' ? st.siblings : [];
  return {
    status: st.status, invitedChildren: st.invitedChildren, parentName: st.parentName,
    siblings: activeSibs, siblingStatus: activeSibs.length > 0 ? st.siblingStatus : 'none',
    contact: st.contact || null, message: st.message || null
  };
}

export function AdminRsvpEditModal(props: AdminRsvpModalProps): React.ReactElement {
  const st = useModalFormState(props.initialRecord);
  const title = props.initialRecord ? 'Edit Guest RSVP' : 'Add Manual RSVP';

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
          <button type="button" onClick={props.onClose} className="rounded-lg px-2.5 py-1 text-sm font-bold text-slate-500">Close</button>
        </div>
        <form onSubmit={async (e) => { e.preventDefault(); await props.onSave(buildModalSaveDto(st)); }} className="mt-4 space-y-4">
          <ModalBodyForm st={st} />
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={props.onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">Cancel</button>
            <button type="submit" data-testid="modal-save-rsvp-btn" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Save RSVP</button>
          </div>
        </form>
      </div>
    </div>
  );
}
