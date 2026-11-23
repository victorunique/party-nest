import type { RsvpRecord } from '../../shared/types/rsvp.types';

const FORMULA_TRIGGERS = ['=', '+', '-', '@', '\t', '\r'];

const CSV_HEADERS = [
  'Status',
  'Invited Children',
  'Invited Count',
  'Siblings',
  'Sibling Count',
  'Sibling Approval',
  'Parent / Guardian',
  'Contact',
  'Message',
  'Source',
  'Submitted At (UTC)'
].join(',');

function escapeCsvCell(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) {
    return '""';
  }
  if (typeof raw === 'number') {
    return String(raw);
  }
  const trimmed = String(raw);
  const safePrefix =
    trimmed.length > 0 && FORMULA_TRIGGERS.some((ch) => trimmed.startsWith(ch))
      ? `'${trimmed}`
      : trimmed;
  return `"${safePrefix.replace(/"/g, '""')}"`;
}

function formatRsvpCsvRow(r: RsvpRecord): string {
  return [
    escapeCsvCell(r.status),
    escapeCsvCell(r.invitedChildren.join('; ')),
    escapeCsvCell(r.invitedChildCount),
    escapeCsvCell(r.siblings.join('; ')),
    escapeCsvCell(r.siblingCount),
    escapeCsvCell(r.siblingStatus),
    escapeCsvCell(r.parentName),
    escapeCsvCell(r.contact ?? ''),
    escapeCsvCell(r.message ?? ''),
    escapeCsvCell(r.source),
    escapeCsvCell(r.createdAt)
  ].join(',');
}

export function serializeRsvpsToCsv(rsvps: readonly RsvpRecord[]): string {
  const rows = rsvps.map(formatRsvpCsvRow);
  return [CSV_HEADERS, ...rows].join('\n');
}
