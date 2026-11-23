const URL_SAFE_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function generatePublicToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let token = '';
  for (const byte of bytes) {
    token += URL_SAFE_ALPHABET[byte % 64];
  }
  return token;
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasscodeWithSalt(
  passcode: string,
  salt = generatePublicToken(12)
): Promise<string> {
  const digest = await sha256Hex(`${salt}:${passcode}`);
  return `sha256$${salt}$${digest}`;
}

export async function verifyPasscodeHash(
  candidatePasscode: string,
  storedRecord: string
): Promise<boolean> {
  if (!storedRecord.startsWith('sha256$')) {
    return constantTimeEqual(candidatePasscode, storedRecord);
  }
  const parts = storedRecord.split('$');
  const salt = parts[1];
  const expectedDigest = parts[2];
  if (!salt || !expectedDigest) {
    return false;
  }
  const actualDigest = await sha256Hex(`${salt}:${candidatePasscode}`);
  return constantTimeEqual(actualDigest, expectedDigest);
}
