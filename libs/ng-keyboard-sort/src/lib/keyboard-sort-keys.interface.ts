/**
 * Key or chord bindings for each keyboard sort action.
 *
 * Each entry is either a `KeyboardEvent.key` value (e.g. `'ArrowUp'`, `'Enter'`,
 * `' '`, `'a'`) or a chord string combining one or more modifiers with `+`
 * (e.g. `'Alt+ArrowUp'`, `'Ctrl+Shift+Space'`).
 *
 * Supported modifiers (case-insensitive, order-independent):
 * `Alt` / `Option`, `Control` / `Ctrl`, `Meta` / `Cmd` / `Command`, and `Shift`.
 * `'Space'` is accepted as an alias for `' '`, and single ASCII letters are
 * matched case-insensitively. Matching requires the exact set of modifiers
 * specified (unmodified bindings ignore events with any modifier held).
 */
export interface KeyboardSortKeysInterface {
  Toggle: string[];
  PickUp: string[];
  PutDown: string[];
  MoveUp: string[];
  MoveDown: string[];
  MoveStart: string[];
  MoveEnd: string[];
}
