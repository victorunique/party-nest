import { calculateEventStats, type RsvpRecordForStats } from '../core/stats/stats.engine';

const HELP_TEXT = `
Party Nest - Multi-Child & Sibling RSVP Statistics CLI
Usage:
  npm run cli:stats -- --json '<JSON array of RSVPs>' [--expected <number>]

Parameters:
  --json      JSON string of RSVP array (status, invitedChildren, siblings, siblingStatus)
  --expected  Optional expected total invited families
  --help      Show this parameter description
`;

const SAMPLE_RSVPS: readonly RsvpRecordForStats[] = [
  { status: 'attending', invitedChildren: ['Emma', 'Sophie'], siblings: ['Jack'], siblingStatus: 'pending' },
  { status: 'attending', invitedChildren: ['Leo'], siblings: ['Noah'], siblingStatus: 'approved' }
];

export function runStatsCli(args: readonly string[]): string {
  if (args.includes('--help')) {
    return HELP_TEXT.trim();
  }
  const jsonIdx = args.indexOf('--json');
  const rawJson = jsonIdx !== -1 && args[jsonIdx + 1] ? args[jsonIdx + 1] : null;
  const expIdx = args.indexOf('--expected');
  const expectedInvites = expIdx !== -1 && args[expIdx + 1] ? Number(args[expIdx + 1]) : null;
  const rsvps: readonly RsvpRecordForStats[] = rawJson ? JSON.parse(rawJson) : SAMPLE_RSVPS;

  return JSON.stringify(calculateEventStats({ expectedInvites, rsvps }), null, 2);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(runStatsCli(process.argv.slice(2)));
}
