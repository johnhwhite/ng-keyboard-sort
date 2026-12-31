import { describe, expect, it } from 'vitest';
import { keyboardEventToChords, normalizeChord } from './keyboard-sort-chord';

describe('keyboard-sort-chord', () => {
  describe('normalizeChord', () => {
    it('normalizes unmodified keys', () => {
      expect(normalizeChord('ArrowUp')).toBe('ArrowUp');
      expect(normalizeChord('Enter')).toBe('Enter');
      expect(normalizeChord(' ')).toBe(' ');
      expect(normalizeChord('Space')).toBe(' ');
      expect(normalizeChord('space')).toBe(' ');
      expect(normalizeChord('a')).toBe('a');
      expect(normalizeChord('A')).toBe('a');
      expect(normalizeChord('+')).toBe('+');
    });

    it('normalizes modifier aliases and ordering canonically', () => {
      expect(normalizeChord('Alt+ArrowUp')).toBe('alt+ArrowUp');
      expect(normalizeChord('Option+ArrowUp')).toBe('alt+ArrowUp');
      expect(normalizeChord('Control+ArrowDown')).toBe('ctrl+ArrowDown');
      expect(normalizeChord('Ctrl+ArrowDown')).toBe('ctrl+ArrowDown');
      expect(normalizeChord('Meta+Enter')).toBe('meta+Enter');
      expect(normalizeChord('Cmd+Enter')).toBe('meta+Enter');
      expect(normalizeChord('Command+Enter')).toBe('meta+Enter');
      expect(normalizeChord('Shift+Space')).toBe('shift+ ');
      expect(normalizeChord('Shift+ ')).toBe('shift+ ');
      expect(normalizeChord('Shift+Ctrl+Meta+Alt+W')).toBe(
        'alt+ctrl+meta+shift+w'
      );
      expect(normalizeChord('alt + shift + arrowdown')).toBe(
        'alt+shift+arrowdown'
      );
    });

    it('handles literal + as the key with modifiers', () => {
      expect(normalizeChord('Ctrl++')).toBe('ctrl++');
      expect(normalizeChord('Alt+Shift++')).toBe('alt+shift++');
    });

    it('returns null for empty or invalid chords', () => {
      expect(normalizeChord('')).toBeNull();
      expect(normalizeChord('   ')).toBeNull();
      expect(normalizeChord('Alt+')).toBeNull();
      expect(normalizeChord('++')).toBeNull();
      expect(normalizeChord('Super+ArrowUp')).toBeNull();
      expect(normalizeChord('Alt++ArrowUp')).toBeNull();
    });
  });

  describe('keyboardEventToChords', () => {
    it('formats unmodified events', () => {
      expect(
        keyboardEventToChords(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
      ).toEqual(['ArrowUp']);
      expect(
        keyboardEventToChords(new KeyboardEvent('keydown', { key: ' ' }))
      ).toEqual([' ']);
      // Caps Lock produces uppercase letter without shiftKey
      expect(
        keyboardEventToChords(new KeyboardEvent('keydown', { key: 'W' }))
      ).toEqual(['w']);
    });

    it('formats modified events with exact modifier flags', () => {
      expect(
        keyboardEventToChords(
          new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true })
        )
      ).toEqual(['alt+ArrowUp']);
      expect(
        keyboardEventToChords(
          new KeyboardEvent('keydown', {
            key: 'W',
            ctrlKey: true,
            shiftKey: true,
          })
        )
      ).toEqual(['ctrl+shift+w']);
    });

    it('includes a fallback from event.code for macOS Option+letter/digit', () => {
      expect(
        keyboardEventToChords(
          new KeyboardEvent('keydown', {
            key: 'Dead',
            code: 'KeyE',
            altKey: true,
          })
        )
      ).toEqual(['alt+Dead', 'alt+e']);
      expect(
        keyboardEventToChords(
          new KeyboardEvent('keydown', {
            key: 'å',
            code: 'KeyA',
            altKey: true,
          })
        )
      ).toEqual(['alt+å', 'alt+a']);
      expect(
        keyboardEventToChords(
          new KeyboardEvent('keydown', {
            key: '¡',
            code: 'Digit1',
            altKey: true,
          })
        )
      ).toEqual(['alt+¡', 'alt+1']);
    });

    it('does not duplicate the key when alt+key already matches event.code', () => {
      expect(
        keyboardEventToChords(
          new KeyboardEvent('keydown', {
            key: 'a',
            code: 'KeyA',
            altKey: true,
          })
        )
      ).toEqual(['alt+a']);
    });

    it('returns an empty array when event.key is empty', () => {
      expect(
        keyboardEventToChords(new KeyboardEvent('keydown', { key: '' }))
      ).toEqual([]);
    });
  });
});
