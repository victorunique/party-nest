import { evaluateDeadline } from '../core/deadline/deadline.engine';
import type { EventStatus } from '../shared/types/event.types';

const HELP_TEXT = `
Party Nest - Deadline & Lifecycle Evaluation CLI
Usage:
  npm run cli:deadline -- --status <draft|published|cancelled|completed|archived> \\
    --start <ISO-8601-UTC> --offset <minutes> [--manual-closed] \\
    [--max <maxChildren>] [--confirmed <currentConfirmed>] [--now <ISO-8601-UTC>]

Parameters:
  --status         Event lifecycle status (default: published)
  --start          Party start UTC timestamp (default: 2027-03-14T14:00:00.000Z)
  --offset         RSVP offset in minutes before start; 0 = no deadline (default: 1440)
  --manual-closed  Flag indicating Admin manually closed RSVPs
  --max            Optional maximum confirmed children capacity
  --confirmed      Current confirmed children count (default: 0)
  --now            Simulated server UTC time (default: current time)
  --help           Show this parameter description
`;

function getArgValue(args: readonly string[], flag: string, fallback: string): string {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? String(args[idx + 1]) : fallback;
}

export function runDeadlineCli(args: readonly string[]): string {
  if (args.includes('--help')) {
    return HELP_TEXT.trim();
  }
  const maxRaw = getArgValue(args, '--max', '');
  const result = evaluateDeadline({
    eventStatus: getArgValue(args, '--status', 'published') as EventStatus,
    partyStartAtUtc: getArgValue(args, '--start', '2027-03-14T14:00:00.000Z'),
    rsvpOffsetMinutes: Number(getArgValue(args, '--offset', '1440')),
    rsvpManualClosed: args.includes('--manual-closed'),
    maxChildren: maxRaw ? Number(maxRaw) : null,
    currentConfirmedChildren: Number(getArgValue(args, '--confirmed', '0')),
    nowUtc: getArgValue(args, '--now', new Date().toISOString())
  });
  return JSON.stringify(result, null, 2);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(runDeadlineCli(process.argv.slice(2)));
}
