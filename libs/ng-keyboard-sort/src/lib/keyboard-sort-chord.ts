const MODIFIER_ALIASES: Record<string, 'alt' | 'ctrl' | 'meta' | 'shift'> = {
  alt: 'alt',
  option: 'alt',
  control: 'ctrl',
  ctrl: 'ctrl',
  meta: 'meta',
  cmd: 'meta',
  command: 'meta',
  shift: 'shift',
};

const ASCII_LETTER = /^[a-zA-Z]$/;
const CODE_KEY_LETTER = /^Key([A-Z])$/;
const CODE_DIGIT = /^Digit([0-9])$/;

function normalizeKey(key: string): string {
  if (key === ' ' || key.toLowerCase() === 'space') {
    return ' ';
  }
  if (ASCII_LETTER.test(key)) {
    return key.toLowerCase();
  }
  return key;
}

function formatChord(
  alt: boolean,
  ctrl: boolean,
  meta: boolean,
  shift: boolean,
  key: string
): string {
  let prefix = '';
  if (alt) {
    prefix += 'alt+';
  }
  if (ctrl) {
    prefix += 'ctrl+';
  }
  if (meta) {
    prefix += 'meta+';
  }
  if (shift) {
    prefix += 'shift+';
  }
  return `${prefix}${key}`;
}

/**
 * Parses a key or chord string (e.g. `'ArrowUp'`, `'Alt+ArrowUp'`,
 * `'Ctrl+Shift+Space'`, `'+'`, `'Ctrl++'`) into a canonical lookup key, or
 * returns `null` if the string is empty or contains an unknown modifier.
 *
 * Modifiers are case-insensitive and order-independent. Supported modifiers
 * and aliases: `Alt`/`Option`, `Control`/`Ctrl`, `Meta`/`Cmd`/`Command`,
 * `Shift`. `'Space'` is accepted as an alias for `' '`, and single ASCII
 * letters are normalized to lowercase.
 *
 * @internal
 */
export function normalizeChord(chord: string): string | null {
  if (!chord) {
    return null;
  }
  if (chord === ' ' || chord === '+') {
    return chord;
  }

  let modifierParts: string[] = [];
  let rawKey: string;

  if (chord.endsWith('++')) {
    rawKey = '+';
    modifierParts = chord.slice(0, -2).split('+');
  } else {
    const lastPlus = chord.lastIndexOf('+');
    if (lastPlus === -1) {
      rawKey = chord;
    } else {
      modifierParts = chord.slice(0, lastPlus).split('+');
      rawKey = chord.slice(lastPlus + 1);
    }
  }

  const key = rawKey === ' ' ? ' ' : rawKey.trim();
  if (!key) {
    return null;
  }

  let alt = false;
  let ctrl = false;
  let meta = false;
  let shift = false;

  for (const part of modifierParts) {
    const alias = part.trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(MODIFIER_ALIASES, alias)) {
      return null;
    }
    const modifier = MODIFIER_ALIASES[alias];
    if (modifier === 'alt') {
      alt = true;
    } else if (modifier === 'ctrl') {
      ctrl = true;
    } else if (modifier === 'meta') {
      meta = true;
    } else {
      shift = true;
    }
  }

  return formatChord(alt, ctrl, meta, shift, normalizeKey(key));
}

/**
 * Converts a `KeyboardEvent` into one or more canonical chord lookup keys
 * matching the format produced by {@link normalizeChord}.
 *
 * When `altKey` is held on macOS, `event.key` can be transformed into a
 * special character or `'Dead'` (e.g. `Option+e` → `'Dead'`, `Option+a` →
 * `'å'`). In that case a secondary key derived from `event.code` (`KeyA`–`KeyZ`
 * or `Digit0`–`Digit9`) is included so chords like `'Alt+a'` still match.
 *
 * @internal
 */
export function keyboardEventToChords(event: KeyboardEvent): string[] {
  if (!event.key) {
    return [];
  }
  const normalizedKey = normalizeKey(event.key);
  const primary = formatChord(
    event.altKey,
    event.ctrlKey,
    event.metaKey,
    event.shiftKey,
    normalizedKey
  );

  if (
    event.altKey &&
    event.code &&
    !ASCII_LETTER.test(normalizedKey) &&
    !/^[0-9]$/.test(normalizedKey)
  ) {
    const letterMatch = CODE_KEY_LETTER.exec(event.code);
    const digitMatch = letterMatch ? null : CODE_DIGIT.exec(event.code);
    const fallbackKey = letterMatch
      ? letterMatch[1].toLowerCase()
      : digitMatch
        ? digitMatch[1]
        : null;
    if (fallbackKey && fallbackKey !== normalizedKey) {
      return [
        primary,
        formatChord(
          event.altKey,
          event.ctrlKey,
          event.metaKey,
          event.shiftKey,
          fallbackKey
        ),
      ];
    }
  }

  return [primary];
}
