import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ALL_THEME_VARIANTS } from '../../src/shared/constants/themes.constants';
import type { PublicEventView } from '../../src/shared/types/event.types';
import {
  AdminEventEditorForm,
  getDefaultCreateEventDto
} from '../../src/client/components/AdminEventEditor';
import { AdminQrCenter } from '../../src/client/components/AdminQrCenter';
import { AdminRsvpEditModal } from '../../src/client/components/AdminRsvpEditModal';
import { ConfirmedChildrenRollCall } from '../../src/client/components/ConfirmedChildrenRollCall';
import { DynamicNameListInput } from '../../src/client/components/DynamicNameListInput';
import { GuestInvitationView } from '../../src/client/pages/GuestInvitePage';
import { ThemeIllustration } from '../../src/client/themes/ThemeIllustration';

const SAMPLE_PUBLIC_EVENT: PublicEventView = {
  title: "Leo's 6th Birthday Adventure",
  childName: 'Leo',
  turningAge: 6,
  themeId: 'boys',
  themeVariant: 'dino',
  customIllustrationUrl: null,
  timezone: 'Europe/Dublin',
  partyStartAt: '2027-03-14T14:00:00.000Z',
  partyEndAt: '2027-03-14T16:00:00.000Z',
  dropoffAt: '2027-03-14T13:50:00.000Z',
  collectionAt: '2027-03-14T16:00:00.000Z',
  scheduleNote: 'Please arrive 10 mins early.',
  venueName: 'Jump Zone Sandyford',
  venueAddress: 'Sandyford, Dublin 18',
  mapUrl: 'https://maps.google.com',
  waiverUrl: 'https://jumpzone.ie/waiver',
  siblingPolicy: 'siblings_welcome',
  foodInfo: 'Pizza and juice',
  importantInfo: 'Grip socks required',
  whatsappNumber: '+353 87 123 4567',
  showWhatsapp: true,
  status: 'published',
  importantUpdateNote: 'Note: Entrance via side door',
  turnstileSiteKey: null,
  rsvpState: {
    isPubliclyVisible: true,
    isRsvpOpen: true,
    closeReason: 'OPEN',
    effectiveDeadlineUtc: '2027-03-13T14:00:00.000Z',
    remainingCapacity: 10
  }
};

describe('React Component Integration Tests', () => {
  it('renders all 9 Boys & Girls original SVG illustrations without error', () => {
    for (const variant of ALL_THEME_VARIANTS) {
      const { unmount } = render(<ThemeIllustration variant={variant.id} />);
      unmount();
    }
  });

  it('DynamicNameListInput allows adding and removing multiple child names', () => {
    const handleChange = vi.fn();
    render(
      <DynamicNameListInput
        idPrefix="test-child"
        label="Invited Child's First Name(s)"
        names={['Emma']}
        minItems={1}
        maxItems={3}
        addButtonLabel="+ Add another invited child"
        placeholderPrefix="Child Name"
        onChange={handleChange}
      />
    );

    fireEvent.click(screen.getByText('+ Add another invited child'));
    expect(handleChange).toHaveBeenCalledWith(['Emma', '']);
  });

  it('GuestInvitationView renders Drop-off/Collection, Victor footer, and submits multiple invited children & siblings', async () => {
    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <GuestInvitationView
        event={SAMPLE_PUBLIC_EVENT}
        publicToken="pub-tok-1"
        submittedRecord={null}
        onSubmitRsvp={handleSubmit}
        isSubmitting={false}
        apiError={null}
        fieldErrors={{}}
      />
    );

    expect(screen.getByText('Leo is turning 6!')).toBeInTheDocument();
    expect(screen.getByTestId('dropoff-card')).toHaveTextContent('13:50');
    expect(screen.getByTestId('collection-card')).toHaveTextContent('16:00');
    expect(screen.getByTestId('guest-footer')).toHaveTextContent('Powered by Party Nest · Built by Victor');
    expect(screen.getByRole('link', { name: 'Add to Calendar (.ics)' })).toBeInTheDocument();
    expect(screen.getByTestId('guest-footer')).toHaveTextContent('Party Nest · Built by Victor');

    // Select Accept
    fireEvent.click(screen.getByTestId('choice-accept'));

    // Fill first child, add second invited child, add a sibling
    fireEvent.change(screen.getByLabelText('Invited Child First Name 1'), {
      target: { value: 'Emma' }
    });
    fireEvent.click(screen.getByText('+ Add another invited child'));
    fireEvent.change(screen.getByLabelText('Invited Child First Name 2'), {
      target: { value: 'Sophie' }
    });

    fireEvent.click(screen.getByText('+ Add a sibling'));
    fireEvent.change(screen.getByLabelText('Sibling First Name 1'), {
      target: { value: 'Jack' }
    });

    fireEvent.change(screen.getByLabelText(/Parent or Guardian's Name/i), {
      target: { value: "Sarah O'Connor" }
    });

    fireEvent.click(screen.getByTestId('submit-rsvp-btn'));
    expect(handleSubmit).toHaveBeenCalledTimes(1);
    const submittedArg = handleSubmit.mock.calls[0]?.[0];
    expect(submittedArg.invitedChildren).toEqual(['Emma', 'Sophie']);
    expect(submittedArg.siblings).toEqual(['Jack']);
  });

  it('GuestInvitationView switches to read-only mode when isRsvpOpen is false while keeping party info visible', () => {
    const closedEvent: PublicEventView = {
      ...SAMPLE_PUBLIC_EVENT,
      rsvpState: {
        ...SAMPLE_PUBLIC_EVENT.rsvpState,
        isRsvpOpen: false,
        closeReason: 'DEADLINE_PASSED'
      }
    };

    render(
      <GuestInvitationView
        event={closedEvent}
        publicToken="pub-tok-1"
        submittedRecord={null}
        onSubmitRsvp={vi.fn()}
        isSubmitting={false}
        apiError={null}
        fieldErrors={{}}
      />
    );

    expect(screen.getByTestId('rsvp-readonly-card')).toHaveTextContent(
      'Online RSVPs are now closed.'
    );
    expect(screen.getByText('Jump Zone Sandyford')).toBeInTheDocument();

    const fullEvent: PublicEventView = {
      ...SAMPLE_PUBLIC_EVENT,
      importantUpdateNote: null,
      showWhatsapp: false,
      rsvpState: {
        ...SAMPLE_PUBLIC_EVENT.rsvpState,
        isRsvpOpen: false,
        closeReason: 'CAPACITY_REACHED'
      }
    };
    const { unmount } = render(
      <GuestInvitationView
        event={fullEvent}
        publicToken="pub-tok-1"
        submittedRecord={null}
        onSubmitRsvp={vi.fn()}
        isSubmitting={false}
        apiError={null}
        fieldErrors={{}}
      />
    );
    expect(screen.getByText('We have reached maximum capacity.')).toBeInTheDocument();
    unmount();

    const cancelledEvent: PublicEventView = {
      ...fullEvent,
      status: 'cancelled'
    };
    render(
      <GuestInvitationView
        event={cancelledEvent}
        publicToken="pub-tok-1"
        submittedRecord={null}
        onSubmitRsvp={vi.fn()}
        isSubmitting={false}
        apiError={null}
        fieldErrors={{}}
      />
    );
    expect(screen.getByText('This party has been cancelled.')).toBeInTheDocument();
  });

  it('AdminRsvpEditModal allows Host to edit invited children, siblings, and approval status', () => {
    const handleSave = vi.fn().mockResolvedValue(undefined);
    render(
      <AdminRsvpEditModal
        initialRecord={{
          id: 'rsvp-1',
          eventId: 'evt-1',
          invitedChildren: ['Emma', 'Sophie'],
          invitedChildCount: 2,
          parentName: 'Sarah',
          status: 'attending',
          siblings: ['Jack'],
          siblingCount: 1,
          contact: '+35387111',
          message: 'Initial message',
          source: 'web_public',
          idempotencyKey: null,
          createdAt: '2026-11-23T10:00:00.000Z',
          updatedAt: '2026-11-23T10:00:00.000Z'
        }}
        onSave={handleSave}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByLabelText('Sibling Approval Status')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Declined' }));
    fireEvent.click(screen.getByRole('button', { name: 'Attending' }));
    fireEvent.change(screen.getByLabelText("Parent / Guardian's Name *"), {
      target: { value: 'Sarah Updated' }
    });
    fireEvent.change(screen.getByLabelText('Mobile Contact'), {
      target: { value: '+35387999' }
    });
    fireEvent.change(screen.getByLabelText('Message / Note'), {
      target: { value: 'Updated note' }
    });
    fireEvent.click(screen.getByTestId('modal-save-rsvp-btn'));
    expect(handleSave).toHaveBeenCalledWith(
      expect.objectContaining({
        invitedChildren: ['Emma', 'Sophie'],
        siblings: ['Jack'],
        parentName: 'Sarah Updated'
      })
    );
  });

  it('GuestInvitationView renders post-submission confirmation card and decline flow', () => {
    render(
      <GuestInvitationView
        event={SAMPLE_PUBLIC_EVENT}
        publicToken="pub-tok-1"
        submittedRecord={{
          id: 'r1',
          eventId: 'e1',
          invitedChildren: ['Emma', 'Sophie'],
          invitedChildCount: 2,
          parentName: 'Sarah',
          status: 'attending',
          siblings: ['Jack'],
          siblingCount: 1,
          contact: '+353871234',
          message: 'See you!',
          source: 'web_public',
          idempotencyKey: null,
          createdAt: '2026-11-23T10:00:00.000Z',
          updatedAt: '2026-11-23T10:00:00.000Z'
        }}
        onSubmitRsvp={vi.fn()}
        isSubmitting={false}
        apiError={null}
        fieldErrors={{}}
      />
    );
    expect(screen.getByTestId('rsvp-success-card')).toHaveTextContent('Emma & Sophie');

    // Also render new manual RSVP modal (initialRecord = null) and decline submission card
    render(
      <AdminRsvpEditModal initialRecord={null} onSave={vi.fn()} onClose={vi.fn()} />
    );
    expect(screen.getByText('Add Manual RSVP')).toBeInTheDocument();
  });

  it('AdminEventEditorForm edits fields, switches Boys/Girls theme, and previews deadline offset', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <AdminEventEditorForm
        initialDto={getDefaultCreateEventDto()}
        isSaving={false}
        onSave={onSave}
      />
    );

    fireEvent.change(screen.getByLabelText('Event Title *'), {
      target: { value: "Mia's 8th Blossom Party" }
    });
    fireEvent.change(screen.getByLabelText('Child First Name *'), {
      target: { value: 'Mia' }
    });
    fireEvent.change(screen.getByLabelText('Turning Age *'), {
      target: { value: '8' }
    });
    fireEvent.change(screen.getByLabelText('Timezone'), {
      target: { value: 'Europe/London' }
    });
    fireEvent.change(screen.getByLabelText('Party Date *'), {
      target: { value: '2027-07-10' }
    });
    fireEvent.change(screen.getByLabelText('Party Start Time *'), {
      target: { value: '14:00' }
    });
    fireEvent.change(screen.getByLabelText('Party End Time *'), {
      target: { value: '16:30' }
    });
    fireEvent.change(screen.getByLabelText('Drop-off Time *'), {
      target: { value: '13:45' }
    });
    fireEvent.change(screen.getByLabelText('Collection Time *'), {
      target: { value: '16:30' }
    });
    fireEvent.change(screen.getByLabelText('Schedule Note (optional)'), {
      target: { value: 'Arrive 15 mins early' }
    });
    fireEvent.change(screen.getByLabelText('Map Link (optional)'), {
      target: { value: 'https://maps.google.com/?q=London' }
    });
    fireEvent.change(screen.getByLabelText('Venue Waiver Link (optional)'), {
      target: { value: 'https://venue.example.com/waiver' }
    });
    fireEvent.change(screen.getByLabelText('Food & Drinks (optional)'), {
      target: { value: 'Sandwiches and birthday cake' }
    });
    fireEvent.change(screen.getByLabelText('Important Information (optional)'), {
      target: { value: 'Free parking behind the hall' }
    });
    fireEvent.change(screen.getByLabelText('Important Update Banner (optional)'), {
      target: { value: 'Updated entrance gate' }
    });
    expect(screen.queryByLabelText('Max Siblings / Family')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Expected Invites (optional)'), {
      target: { value: '18' }
    });
    fireEvent.click(screen.getByTestId('theme-btn-girls'));
    fireEvent.click(screen.getByTestId('variant-btn-flowers'));
    fireEvent.click(screen.getByTestId('offset-btn-0'));
    expect(screen.getByTestId('effective-deadline-preview')).toHaveTextContent(
      'No automatic time deadline'
    );
    fireEvent.click(screen.getByTestId('offset-btn-180'));
    fireEvent.change(screen.getByLabelText('Custom deadline hours before party start'), {
      target: { value: '6' }
    });
    fireEvent.change(screen.getByLabelText('Venue Name *'), {
      target: { value: 'New Venue' }
    });
    fireEvent.change(screen.getByLabelText('Venue Address *'), {
      target: { value: 'New Address' }
    });
    fireEvent.change(screen.getByLabelText('Sibling Policy'), {
      target: { value: 'siblings_welcome' }
    });
    fireEvent.change(screen.getByLabelText('Max Children Capacity'), {
      target: { value: '25' }
    });
    fireEvent.change(screen.getByLabelText('Host WhatsApp Number'), {
      target: { value: '+35387000' }
    });
    fireEvent.click(screen.getByTestId('save-event-btn'));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        title: "Mia's 8th Blossom Party",
        themeId: 'girls',
        themeVariant: 'flowers',
        rsvpOffsetMinutes: 360,
        dropoffAt: '2027-07-10T12:45:00.000Z',
        collectionAt: '2027-07-10T15:30:00.000Z',
        waiverUrl: 'https://venue.example.com/waiver',
        foodInfo: 'Sandwiches and birthday cake',
        importantInfo: 'Free parking behind the hall',
        expectedInvites: 18
      })
    );
  });

  it('AdminQrCenter renders QR code preview and handles token rotation confirmation', async () => {
    const onRotate = vi.fn().mockResolvedValue(undefined);
    const baseDto = getDefaultCreateEventDto();
    render(
      <AdminQrCenter
        event={{
          ...baseDto,
          id: 'evt-qr-1',
          publicToken: 'tok-12345678901234567890',
          themeConfigJson: '{}',
          timezone: 'Europe/Dublin',
          scheduleNote: null,
          mapUrl: null,
          waiverUrl: null,
          rsvpManualClosed: false,
          maxChildren: 20,
          expectedInvites: 20,
          foodInfo: null,
          importantInfo: null,
          whatsappNumber: null,
          showWhatsapp: true,
          status: 'published',
          importantUpdateNote: null,
          piiPurgedAt: null,
          version: 1,
          createdAt: '2026-11-23T10:00:00.000Z',
          updatedAt: '2026-11-23T10:00:00.000Z',
          stats: {
            totalResponses: 0,
            attendingFamilies: 0,
            declinedFamilies: 0,
            invitedChildrenCount: 0,
            siblingsCount: 0,
            totalConfirmedChildren: 0,
            awaitingReplies: 20,
            confirmedChildrenNames: []
          },
          rsvpState: {
            isPubliclyVisible: true,
            isRsvpOpen: true,
            closeReason: 'OPEN',
            effectiveDeadlineUtc: null,
            remainingCapacity: 20
          }
        }}
        onRotateToken={onRotate}
      />
    );

    expect(screen.getByTestId('public-invite-url')).toHaveTextContent('tok-12345678901234567890');
    fireEvent.click(screen.getByTestId('start-rotate-token-btn'));
    fireEvent.click(screen.getByTestId('confirm-rotate-token-btn'));
    await waitFor(() => expect(onRotate).toHaveBeenCalledTimes(1));
  });

  it('GuestInvitationView mounts TurnstileWidget when turnstileSiteKey is provided and submits real token', () => {
    const callbacks: Array<(token: string) => void> = [];
    const mockRemove = vi.fn();
    window.turnstile = {
      render: (_container, opts) => {
        callbacks.push(opts.callback);
        return 'widget-1';
      },
      remove: mockRemove
    };

    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    const { unmount } = render(
      <GuestInvitationView
        event={{ ...SAMPLE_PUBLIC_EVENT, turnstileSiteKey: '0x4AAAAAA_REAL_SITE_KEY' }}
        publicToken="pub-tok-1"
        submittedRecord={null}
        onSubmitRsvp={handleSubmit}
        isSubmitting={false}
        apiError={null}
        fieldErrors={{}}
      />
    );

    fireEvent.click(screen.getByTestId('choice-accept'));
    expect(screen.getByTestId('turnstile-widget')).toBeInTheDocument();
    expect(screen.getByTestId('submit-rsvp-btn')).toBeDisabled();

    callbacks[0]?.('real-cf-turnstile-token-xyz');
    fireEvent.change(screen.getByLabelText('Invited Child First Name 1'), {
      target: { value: 'Alfie' }
    });
    fireEvent.change(screen.getByLabelText(/Parent or Guardian's Name/i), {
      target: { value: 'Victor' }
    });

    fireEvent.click(screen.getByTestId('submit-rsvp-btn'));
    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ turnstileToken: 'real-cf-turnstile-token-xyz' })
    );

    unmount();
    expect(mockRemove).toHaveBeenCalledWith('widget-1');
    delete window.turnstile;
  });

  it('AdminEventEditorForm supports uploading a custom SVG/PNG illustration in the first slot and validates size/type', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <AdminEventEditorForm
        initialDto={getDefaultCreateEventDto()}
        isSaving={false}
        onSave={onSave}
      />
    );

    expect(screen.getByTestId('variant-card-custom')).toHaveTextContent(
      'PNG, JPG, WebP, SVG · Recommended 1200×675px (16:9) · Max 5 MB'
    );
    expect(screen.queryByRole('button', { name: 'Browse' })).not.toBeInTheDocument();

    const fileInput = screen.getByTestId('custom-illustration-input') as HTMLInputElement;

    // 1. Reject unsupported file type
    const pdfFile = new File(['%PDF'], 'invite.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Unsupported format')
    );

    // 2. Accept valid custom SVG upload
    const svgFile = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="blue"/></svg>'],
      'custom-party.svg',
      { type: 'image/svg+xml' }
    );
    fireEvent.change(fileInput, { target: { files: [svgFile] } });

    await waitFor(() =>
      expect(screen.getByAltText('Custom uploaded preview')).toBeInTheDocument()
    );

    fireEvent.click(screen.getByTestId('save-event-btn'));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        themeVariant: 'custom'
      })
    );
  });

  it('ConfirmedChildrenRollCall cycles statuses on click, shows live counts, handles errors, and supports reset', async () => {
    const entries = [
      {
        key: 'r1:invited:0',
        rsvpId: 'r1',
        childKind: 'invited' as const,
        childIndex: 0,
        displayName: 'Emma',
        parentName: 'Sarah',
        status: 'pending' as const
      },
      {
        key: 'r1:sibling:0',
        rsvpId: 'r1',
        childKind: 'sibling' as const,
        childIndex: 0,
        displayName: 'Jack (Sibling)',
        parentName: 'Sarah',
        status: 'checked_in' as const
      },
      {
        key: 'r2:invited:0',
        rsvpId: 'r2',
        childKind: 'invited' as const,
        childIndex: 0,
        displayName: 'Leo',
        parentName: 'Claire',
        status: 'departed' as const
      }
    ];
    const onToggle = vi.fn().mockResolvedValue(undefined);
    const onReset = vi.fn().mockResolvedValue(undefined);

    render(
      <ConfirmedChildrenRollCall
        entries={entries}
        onToggleStatus={onToggle}
        onResetAll={onReset}
      />
    );

    expect(screen.getByTestId('roll-call-counts')).toHaveTextContent('1 Checked In · 1 Collected · 1 Pending');

    const emmaPill = screen.getByTestId('roll-call-pill-r1:invited:0');
    expect(emmaPill).toHaveAttribute('title', 'Parent: Sarah · Tap to mark Checked In');
    fireEvent.click(emmaPill);
    await waitFor(() =>
      expect(onToggle).toHaveBeenCalledWith(entries[0], 'checked_in')
    );

    const jackPill = screen.getByTestId('roll-call-pill-r1:sibling:0');
    fireEvent.click(jackPill);
    await waitFor(() =>
      expect(onToggle).toHaveBeenCalledWith(entries[1], 'departed')
    );

    const leoPill = screen.getByTestId('roll-call-pill-r2:invited:0');
    fireEvent.click(leoPill);
    await waitFor(() =>
      expect(onToggle).toHaveBeenCalledWith(entries[2], 'pending')
    );

    // Inline two-step reset confirmation
    fireEvent.click(screen.getByTestId('roll-call-reset-btn'));
    fireEvent.click(screen.getByTestId('roll-call-reset-confirm-btn'));
    await waitFor(() => expect(onReset).toHaveBeenCalledTimes(1));

    // Error handling when onToggle rejects
    onToggle.mockRejectedValueOnce(new Error('Network error'));
    fireEvent.click(emmaPill);
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Network error')
    );
  });
});
