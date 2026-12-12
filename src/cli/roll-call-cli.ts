import {
  buildRollCallEntries,
  getNextRollCallStatus,
  summarizeRollCall,
  type RsvpRecordForRollCall
} from '../core/roll-call/roll-call.engine';
import type { RollCallStatus } from '../shared/types/rsvp.types';

const HELP_TEXT = `
Party Nest - Confirmed Children Roll-Call CLI
Usage:
  npm run cli:roll-call -- [--json '<JSON array of RSVPs>'] [--next <pending|checked_in|departed>]

Parameters:
  --json  Optional JSON array of RSVPs (id, status, parentName, invitedChildren, siblings)
  --next  Optional current roll-call status to compute the next cycled status
  --help  Show this parameter description
`;

const SAMPLE_RSVPS: readonly RsvpRecordForRollCall[] = [
  { id: 'rsvp-1', status: 'attending', parentName: 'Sarah', invitedChildren: ['Emma'], siblings: ['Jack'] },
  { id: 'rsvp-2', status: 'attending', parentName: 'Claire', invitedChildren: ['Leo'], siblings: [] }
];

export function runRollCallCli(args: readonly string[]): string {
  if (args.includes('--help')) {
    return HELP_TEXT.trim();
  }
  const nextIdx = args.indexOf('--next');
  if (nextIdx !== -1 && args[nextIdx + 1]) {
    const current = args[nextIdx + 1] as RollCallStatus;
    return JSON.stringify({ current, next: getNextRollCallStatus(current) }, null, 2);
  }
  const jsonIdx = args.indexOf('--json');
  const rawJson = jsonIdx !== -1 && args[jsonIdx + 1] ? args[jsonIdx + 1] : null;
  const rsvps: readonly RsvpRecordForRollCall[] = rawJson ? JSON.parse(rawJson) : SAMPLE_RSVPS;
  const entries = buildRollCallEntries(rsvps, new Map());
  return JSON.stringify({ entries, summary: summarizeRollCall(entries) }, null, 2);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(runRollCallCli(process.argv.slice(2)));
}
