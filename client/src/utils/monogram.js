const TONES = ['indigo', 'violet', 'emerald', 'amber', 'rose', 'sky'];

/** Same company name always gets the same soft avatar colour. */
export function getMonogramTone(name = '') {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return TONES[hash % TONES.length];
}
