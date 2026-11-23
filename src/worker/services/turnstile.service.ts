export async function verifyTurnstileToken(
  token: string | null | undefined,
  secretKey: string | undefined
): Promise<boolean> {
  if (!secretKey || secretKey.startsWith('1x0000000000000000000000000000000AA')) {
    return token !== 'FORCE_TURNSTILE_FAIL';
  }
  if (!token) {
    return false;
  }

  try {
    const formData = new URLSearchParams();
    formData.set('secret', secretKey);
    formData.set('response', token);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString()
    });
    const body = (await res.json()) as { readonly success?: boolean };
    return Boolean(body.success);
  } catch {
    return false;
  }
}
