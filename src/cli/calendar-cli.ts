import { generateEventIcs } from '../core/calendar/calendar.engine';

const HELP_TEXT = `
Party Nest - RFC 5545 iCalendar (.ics) Generator CLI
Usage:
  npm run cli:calendar -- --title "Leo's 6th Party" --child "Leo" --age 6 \\
    --start 2027-03-14T14:00:00.000Z --end 2027-03-14T16:00:00.000Z \\
    --dropoff 2027-03-14T13:50:00.000Z --collection 2027-03-14T16:00:00.000Z \\
    --venue "Jump Zone" --address "Sandyford, Dublin 18"

Parameters:
  --title       Event title
  --child       Birthday child's first name
  --age         Turning age (1-18)
  --start       Party start UTC ISO timestamp
  --end         Party end UTC ISO timestamp
  --dropoff     Drop-off UTC ISO timestamp
  --collection  Collection UTC ISO timestamp
  --venue       Venue name
  --address     Venue address
  --help        Show this parameter description
`;

function argVal(args: readonly string[], flag: string, fallback: string): string {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? String(args[idx + 1]) : fallback;
}

export function runCalendarCli(args: readonly string[]): string {
  if (args.includes('--help')) {
    return HELP_TEXT.trim();
  }
  return generateEventIcs({
    id: 'cli-preview',
    title: argVal(args, '--title', "Leo's 6th Birthday Party"),
    childName: argVal(args, '--child', 'Leo'),
    turningAge: Number(argVal(args, '--age', '6')),
    timezone: 'Europe/Dublin',
    partyStartAt: argVal(args, '--start', '2027-03-14T14:00:00.000Z'),
    partyEndAt: argVal(args, '--end', '2027-03-14T16:00:00.000Z'),
    dropoffAt: argVal(args, '--dropoff', '2027-03-14T13:50:00.000Z'),
    collectionAt: argVal(args, '--collection', '2027-03-14T16:00:00.000Z'),
    scheduleNote: 'Please arrive 10 mins early.',
    venueName: argVal(args, '--venue', 'Jump Zone Sandyford'),
    venueAddress: argVal(args, '--address', 'Dublin 18')
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(runCalendarCli(process.argv.slice(2)));
}
