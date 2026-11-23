import { generatePublicToken, hashPasscodeWithSalt } from '../core/crypto/crypto.engine';

const HELP_TEXT = `
Party Nest - Security Token & Passcode Hash CLI
Usage:
  npm run cli:token -- generate-token
  npm run cli:token -- hash-passcode <your-passcode>

Parameters:
  generate-token            Generate a new 128-bit+ URL-safe public invitation token
  hash-passcode <passcode>  Generate a salted SHA-256 hash string for ADMIN_PASSCODE_HASH
  --help                    Show this parameter description
`;

export async function runTokenCli(args: readonly string[]): Promise<string> {
  if (args.includes('--help') || args.length === 0) {
    return HELP_TEXT.trim();
  }
  if (args[0] === 'generate-token') {
    return generatePublicToken();
  }
  if (args[0] === 'hash-passcode' && args[1]) {
    return hashPasscodeWithSalt(args[1]);
  }
  return HELP_TEXT.trim();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runTokenCli(process.argv.slice(2)).then((out) => console.log(out));
}
