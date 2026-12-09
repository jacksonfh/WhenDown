const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function generateShareCode(length = 8): string {
  return randomString(length, ALPHABET);
}

export function generateAdminCode(length = 16): string {
  return randomString(length, ALPHABET);
}

export function generateResponseToken(length = 32): string {
  return randomString(length, ALPHABET);
}

function randomString(length: number, alphabet: string): string {
  const out = new Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) {
      out[i] = alphabet[buf[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      out[i] = alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return out.join('');
}
