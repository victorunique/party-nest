import { expect, test } from '@playwright/test';

const REQUIRED_VIEWPORTS = [
  { width: 320, height: 568, label: 'Mobile-S (320px)' },
  { width: 375, height: 667, label: 'Mobile-M (375px)' },
  { width: 390, height: 844, label: 'Mobile-L (390px)' },
  { width: 768, height: 1024, label: 'Tablet-Portrait (768px)' },
  { width: 1024, height: 768, label: 'Tablet-Landscape / Laptop (1024px)' },
  { width: 1440, height: 900, label: 'Desktop (1440px)' },
  { width: 1920, height: 1080, label: 'Full-HD Desktop (1920px)' }
] as const;

test.describe('Party Nest v4.0 GA - Full Browser E2E Suite', () => {
  test('Full Host & Invitee Journey: Admin login -> Create & Publish Event -> Guest Mobile Multi-Child & Sibling RSVP -> Admin Edit -> Invited-Only Policy -> Read-Only Mode', async ({
    page
  }) => {
    // 1. Host logs into Admin Dashboard
    await page.goto('/admin');
    await expect(page.getByText('Party Nest Admin')).toBeVisible();
    await page.getByLabel('Enter your admin passcode').fill('PartyNest2027!');
    await page.getByTestId('admin-login-btn').click();

    await expect(page.getByTestId('new-party-btn')).toBeVisible();
    await page.getByTestId('new-party-btn').click();

    // 2. Host configures a Birthday Event (Boys Dino theme, custom Drop-off/Collection, Waiver, Food & Important Info)
    await page.getByLabel('Event Title *').fill("Leo's 6th Dino Jump Party");
    await page.getByLabel('Child First Name *').fill('Leo');
    await page.getByLabel('Turning Age *').fill('6');
    await page.getByLabel('Drop-off Time *').fill('13:40');
    await page.getByLabel('Collection Time *').fill('16:15');
    await page.getByLabel('Venue Waiver Link (optional)').fill('https://jumpzone.ie/waiver');
    await page.getByLabel('Food & Drinks (optional)').fill('Pizza and fresh fruit provided.');
    await page.getByLabel('Important Information (optional)').fill('Please wear grip socks.');
    await page.getByTestId('theme-btn-boys').click();
    await expect(page.getByTestId('variant-card-custom')).toContainText('Max 5 MB');
    await page.getByTestId('variant-btn-dino').click();
    await expect(page.locator('#evt-sibling-policy option')).toHaveCount(2);
    await expect(page.locator('#evt-sibling-policy')).toHaveValue('siblings_welcome');
    await expect(page.locator('#evt-max-siblings')).toHaveCount(0);
    await page.getByTestId('offset-btn-1440').click();
    await expect(page.getByTestId('effective-deadline-preview')).toContainText(
      'RSVPs will automatically close on'
    );
    await page.getByTestId('save-event-btn').click();

    // 3. Publish the event and extract the unique Public Token URL
    await expect(page.getByTestId('event-status-badge')).toHaveText('draft');
    await expect(page.getByTestId('publish-party-btn')).toBeVisible();
    await page.getByTestId('publish-party-btn').click();
    await expect(page.getByTestId('publish-party-btn')).toBeHidden();
    await expect(page.getByTestId('event-status-badge')).toHaveText('published');
    await expect(page.getByTestId('event-rsvp-state-badge')).toHaveText('RSVPs Open');

    await page.getByTestId('tab-qr').click();
    await expect(page.getByTestId('qr-preview-img')).toBeVisible();
    const publicInviteUrl = await page.getByTestId('public-invite-url').innerText();
    const tokenMatch = publicInviteUrl.match(/\/invite\/([A-Za-z0-9_-]+)$/);
    expect(tokenMatch?.[1]).toBeTruthy();
    const publicToken = tokenMatch![1]!;

    // 4. Invitee scans QR code on Mobile (375x667) and views invitation
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`/invite/${publicToken}`);

    await expect(page.getByRole('heading', { name: 'Leo is turning 6!' })).toBeVisible();
    await expect(page.getByTestId('dropoff-card')).toContainText('13:40');
    await expect(page.getByTestId('collection-card')).toContainText('16:15');
    await expect(page.getByRole('link', { name: 'Complete Venue Waiver' })).toHaveAttribute(
      'href',
      'https://jumpzone.ie/waiver'
    );
    await expect(page.getByText('Pizza and fresh fruit provided.')).toBeVisible();
    await expect(page.getByText('Please wear grip socks.')).toBeVisible();
    await expect(page.getByText('Party Nest · Built by Victor', { exact: true })).toBeVisible();

    // 5. Invitee selects "Yes, we'll be there!", adds 2 invited children (twins) and 1 sibling
    await page.getByTestId('choice-accept').click();
    await page.getByRole('textbox', { name: 'Invited Child First Name 1' }).fill('Emma');
    await page.getByRole('button', { name: '+ Add another invited child' }).click();
    await page.getByRole('textbox', { name: 'Invited Child First Name 2' }).fill('Sophie');

    await page.getByRole('button', { name: '+ Add a sibling' }).click();
    await page.getByRole('textbox', { name: 'Sibling First Name 1' }).fill('Jack');

    await page.getByLabel("Parent or Guardian's Name *").fill("Sarah O'Connor");
    await page.getByLabel('Mobile Number (optional)').fill('+353 86 987 6543');
    await page.getByLabel('Message to the Host (optional)').fill('The twins cannot wait!');

    await page.getByTestId('submit-rsvp-btn').click();

    // 6. One-time submission confirmation screen (no guest edit link, shows Add to Calendar & WhatsApp instruction)
    await expect(page.getByTestId('rsvp-success-card')).toBeVisible();
    await expect(page.getByTestId('rsvp-success-card')).toContainText('Emma & Sophie');
    await expect(page.getByTestId('rsvp-success-card')).toContainText('Siblings (1): Jack');
    await expect(page.getByTestId('rsvp-success-card')).not.toContainText('pending');
    await expect(page.getByTestId('rsvp-success-card')).toContainText(
      'Need to make a change to your RSVP? Please contact the host via WhatsApp'
    );

    // 7. Host views real-time RSVP dashboard on Desktop, verifies sibling is immediately confirmed, and edits RSVP on behalf of guest
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin');
    await page.getByRole('button', { name: 'Manage & View RSVPs' }).first().click();

    await expect(page.getByTestId('stat-total-responses')).toHaveText('1');
    await expect(page.getByTestId('stat-confirmed-children')).toHaveText('3');
    await expect(page.getByTestId('stat-pending-siblings')).toHaveCount(0);

    // Host edits the RSVP on behalf of Guest (adds another sibling Noah and updates message)
    await page.getByRole('button', { name: 'Edit RSVP' }).first().click();
    await expect(page.getByLabel('Sibling Approval Status')).toHaveCount(0);
    await page.getByRole('button', { name: '+ Add a sibling' }).click();
    await page.getByRole('textbox', { name: 'Sibling Name 2' }).fill('Noah');
    await page.getByLabel('Message / Note').fill('Added Noah via WhatsApp!');
    await page.getByTestId('modal-save-rsvp-btn').click();

    // Confirmed children updates immediately from 3 to 4
    await expect(page.getByTestId('stat-confirmed-children')).toHaveText('4');

    // Interactive Confirmed Children Roll-Call: cycle states, verify D1 reload persistence, and reset
    const rollCallBox = page.getByTestId('confirmed-children-roll-call');
    await expect(rollCallBox).toBeVisible();
    await expect(page.getByTestId('roll-call-counts')).toHaveText('0 Checked In · 0 Collected · 4 Pending');

    const emmaPill = rollCallBox.getByRole('button', { name: /^Emma \(Parent:/ });
    const jackPill = rollCallBox.getByRole('button', { name: /^Jack \(Sibling\)/ });

    await emmaPill.click();
    await expect(emmaPill).toHaveAttribute('data-status', 'checked_in');
    await expect(page.getByTestId('roll-call-counts')).toHaveText('1 Checked In · 0 Collected · 3 Pending');

    await jackPill.click();
    await expect(jackPill).toHaveAttribute('data-status', 'checked_in');
    await jackPill.click();
    await expect(jackPill).toHaveAttribute('data-status', 'departed');
    await expect(page.getByTestId('roll-call-counts')).toHaveText('1 Checked In · 1 Collected · 2 Pending');

    // Reload page and verify persisted roll-call state survives refresh
    await page.reload();
    await expect(page.getByTestId('confirmed-children-roll-call')).toBeVisible();
    await expect(
      page.getByTestId('confirmed-children-roll-call').getByRole('button', { name: /^Emma \(Parent:/ })
    ).toHaveAttribute('data-status', 'checked_in');
    await expect(
      page.getByTestId('confirmed-children-roll-call').getByRole('button', { name: /^Jack \(Sibling\)/ })
    ).toHaveAttribute('data-status', 'departed');

    // Reset all roll-call statuses back to pending
    await page.getByTestId('roll-call-reset-btn').click();
    await page.getByTestId('roll-call-reset-confirm-btn').click();
    await expect(page.getByTestId('roll-call-counts')).toHaveText('0 Checked In · 0 Collected · 4 Pending');

    // 8. Host switches policy to Invited Children Only -> Guest page hides sibling inputs
    await page.getByTestId('tab-edit').click();
    await page.locator('#evt-sibling-policy').selectOption('invited_only');
    await page.getByTestId('save-event-btn').click();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/invite/${publicToken}`);
    await expect(page.getByText('Please note this party is for invited children only.')).toBeVisible();
    await page.getByTestId('choice-accept').click();
    await expect(page.getByRole('button', { name: '+ Add a sibling' })).toHaveCount(0);

    // 9. Host manually closes RSVPs (or deadline passes) -> Guest page switches to Read-Only mode
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin');
    await page.getByRole('button', { name: 'Manage & View RSVPs' }).first().click();
    await page.getByTestId('tab-edit').click();
    await page.locator('#evt-manual-close').check();
    await page.getByTestId('save-event-btn').click();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/invite/${publicToken}`);
    await expect(page.getByTestId('rsvp-readonly-card')).toContainText(
      'Online RSVPs are now closed.'
    );
    await expect(page.getByTestId('dropoff-card')).toContainText('13:40');
    await expect(page.getByText('Jump Zone Sandyford')).toBeVisible();
  });

  test('Responsive Pixel-Perfection Across All 7 Viewports (320px to 1920px): Zero Horizontal Overflow & Interactive Sandbox', async ({
    page
  }) => {
    for (const vp of REQUIRED_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/sandbox');

      await expect(page.getByRole('heading', { name: 'Leo is turning 6!' })).toBeVisible();
      if (vp.width < 640) {
        await expect(page.getByText('Party Nest · Built by Victor', { exact: true })).toBeVisible();
        await expect(page.getByText('Powered by Party Nest · Built by Victor', { exact: true })).toBeHidden();
      } else {
        await expect(page.getByText('Powered by Party Nest · Built by Victor', { exact: true })).toBeVisible();
        await expect(page.getByText('Party Nest · Built by Victor', { exact: true })).toBeHidden();
      }

      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(hasHorizontalOverflow, `Viewport ${vp.label} must not overflow horizontally`).toBe(
        false
      );
    }
  });
});
