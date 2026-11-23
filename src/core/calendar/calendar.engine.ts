import type { EventTimezone } from '../../shared/types/event.types';
import { formatEnGbDateTime } from '../deadline/deadline.engine';

export interface CalendarEventInput {
  readonly id: string;
  readonly title: string;
  readonly childName: string;
  readonly turningAge: number;
  readonly timezone: EventTimezone;
  readonly partyStartAt: string;
  readonly partyEndAt: string;
  readonly dropoffAt: string;
  readonly collectionAt: string;
  readonly scheduleNote: string | null;
  readonly venueName: string;
  readonly venueAddress: string;
}

function toIcsUtcTimestamp(utcIso: string): string {
  return new Date(utcIso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function generateEventIcs(event: CalendarEventInput): string {
  const dropoffFmt = formatEnGbDateTime(event.dropoffAt, event.timezone);
  const collectionFmt = formatEnGbDateTime(event.collectionAt, event.timezone);
  const descriptionParts = [
    `${event.childName} is turning ${event.turningAge}!`,
    `Drop-off Time: ${dropoffFmt.timeLabel}`,
    `Collection Time: ${collectionFmt.timeLabel}`
  ];
  if (event.scheduleNote) {
    descriptionParts.push(`Note: ${event.scheduleNote}`);
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Victor//Birthday Party Invitation//EN-GB',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:party-${event.id}@partynest.local`,
    `DTSTAMP:${toIcsUtcTimestamp(event.partyStartAt)}`,
    `DTSTART:${toIcsUtcTimestamp(event.partyStartAt)}`,
    `DTEND:${toIcsUtcTimestamp(event.partyEndAt)}`,
    `SUMMARY:${escapeIcsText(`${event.childName}'s ${event.turningAge}th Birthday - ${event.title}`)}`,
    `LOCATION:${escapeIcsText(`${event.venueName}, ${event.venueAddress}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  return `${lines.join('\r\n')}\r\n`;
}
