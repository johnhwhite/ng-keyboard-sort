import {
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  EmbeddedViewRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { KeyboardSortHandleDirective } from './keyboard-sort-handle.directive';
import { KeyboardSortListContext } from './keyboard-sort-list-context';
import {
  FocusableOption,
  FocusMonitor,
  FocusOrigin,
  InputModalityDetector,
} from '@angular/cdk/a11y';
import { KeyboardSortKeysInterface } from './keyboard-sort-keys.interface';
import { keyboardEventToChords, normalizeChord } from './keyboard-sort-chord';

type KeyboardSortAction = keyof KeyboardSortKeysInterface;

const TEXT_NODE = 3;
const INTERACTIVE_DESCENDANT_SELECTOR =
  'a[href], button, input, select, textarea, summary, [contenteditable]';

/**
 * Resolution order when `kbdSortKeyOverrides` maps the same key to more
 * than one action.
 */
const ACTION_PRIORITY: readonly KeyboardSortAction[] = [
  'Toggle',
  'MoveUp',
  'MoveDown',
  'MoveStart',
  'MoveEnd',
  'PickUp',
  'PutDown',
];

@Directive({
  selector: '[kbdSortItem]',
  exportAs: 'kbdSortItem',
  host: {
    '[attr.tabindex]': 'isActiveTabStop() ? "0" : "-1"',
    '[class.kbd-sort-item]': 'true',
    '[class.kbd-sort-item-disabled]': 'kbdSortItemDisabled()',
    '[class.kbd-sort-item-enabled]': '!kbdSortItemDisabled()',
    '[class.kbd-sort-item-activated]': 'activated()',
    '[class.kbd-sort-item-focused]': 'focused()',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-roledescription]': 'kbdSortItemRoleDescription() || null',
    '(mousedown)': 'onPointerDown()',
    '(touchstart)': 'onPointerDown()',
    '(focusout)': 'onFocusOut($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class KeyboardSortItemDirective implements FocusableOption {
  public readonly handles = contentChildren(KeyboardSortHandleDirective);

  public position = input.required<number, unknown>({
    alias: 'kbdSortItem',
    transform: numberAttribute,
  });
  public readonly activated = model<boolean>(false);
  readonly #focusOrigin = signal<FocusOrigin>(null);
  /**
   * @internal
   */
  public readonly focused = linkedSignal<boolean, boolean>({
    source: this.activated,
    computation: (activated, previous) =>
      activated || this.isDisabled()
        ? false
        : (previous?.value ?? false) ||
          (this.#isKeyboardOrProgramOrigin(this.#focusOrigin()) &&
            this.elementRef.nativeElement.matches(':focus-within')),
  });
  public readonly kbdSortItemDisabled = model<boolean>(false);
  /**
   * Accessible label announced when this item is grabbed, moved, or
   * dropped. Defaults to the item's text content.
   */
  public readonly kbdSortItemLabel = input<string>('');
  /**
   * Sets `aria-roledescription` on this item (e.g. "sortable item"). Left
   * unset by default: only the consumer knows whether the item already has
   * a native or ARIA role this would conflict with.
   */
  public readonly kbdSortItemRoleDescription = input<string>('');

  public get disabled(): boolean {
    return this.kbdSortItemDisabled();
  }
  public set disabled(value: boolean) {
    this.kbdSortItemDisabled.set(value);
  }

  public readonly kbdSortItemActivated = output<boolean>();
  public readonly kbdSortItemFocused = output<boolean>();
  public readonly elementRef = inject(ElementRef<HTMLElement>);

  public readonly isDisabled = computed<boolean>(() => {
    const itemDisabled = this.kbdSortItemDisabled();
    const listDisabled = !!this.#list()?.kbdSortListDisabled();
    return itemDisabled || listDisabled;
  });

  /**
   * Whether this item is the list's current roving tab stop.
   * @internal
   */
  protected readonly isActiveTabStop = computed<boolean>(() => {
    const list = this.#list();
    return (
      !!list &&
      !list.kbdSortListDisabled() &&
      list.activeIndex() === this.position()
    );
  });

  /**
   * Root nodes of embedded views this item's own structural directives
   * (`kbdSortKeyboardSortItemIfActive`/`...IfFocused`) have projected into
   * the item element, e.g. an "Active"/"Focused" indicator. Excluded from
   * the text-content fallback in `label()` so those indicators are never
   * announced as part of the item's own label.
   */
  readonly #projectedViews = new Set<EmbeddedViewRef<unknown>>();

  /**
   * Registers an embedded view this item's own structural directives
   * projected into the item element, so `label()` can exclude it.
   * @internal
   */
  public registerProjectedView(view: EmbeddedViewRef<unknown>): void {
    this.#projectedViews.add(view);
  }

  /**
   * Unregisters a view previously passed to `registerProjectedView`.
   * @internal
   */
  public unregisterProjectedView(view: EmbeddedViewRef<unknown>): void {
    this.#projectedViews.delete(view);
  }

  /**
   * Label announced for this item. Falls back to the item's text content
   * when `kbdSortItemLabel` isn't set, read fresh on every call and
   * excluding anything projected by this item's own structural directives
   * (e.g. an "Active"/"Focused" indicator).
   * @internal
   */
  public label(): string {
    const explicit = this.kbdSortItemLabel();
    if (explicit) {
      return explicit;
    }
    const excluded = new Set<Node>();
    for (const view of this.#projectedViews) {
      for (const node of view.rootNodes) {
        excluded.add(node);
      }
    }
    const text = this.#collectText(this.elementRef.nativeElement, excluded);
    return text.replace(/\s+/g, ' ').trim();
  }

  #collectText(node: Node, excluded: ReadonlySet<Node>): string {
    if (excluded.has(node)) {
      return '';
    }
    if (node.nodeType === TEXT_NODE) {
      return node.textContent || '';
    }
    let text = '';
    for (const child of Array.from(node.childNodes)) {
      text += this.#collectText(child, excluded);
    }
    return text;
  }

  /**
   * @internal
   */
  protected readonly describedBy = computed<string | null>(
    () => this.#list()?.kbdSortListDescribedBy() || null
  );

  readonly #list = inject(KeyboardSortListContext).list;
  readonly #doc = inject(DOCUMENT);
  readonly #focusMonitor = inject(FocusMonitor);
  readonly #inputModalityDetector = inject(InputModalityDetector);
  readonly #destroyRef = inject(DestroyRef);
  readonly #keyCombinations = computed<KeyboardSortKeysInterface>(() => {
    const kbdSortListOrientation = this.#list()?.kbdSortListOrientation();
    const keys: KeyboardSortKeysInterface = {
      Toggle: ['Enter', ' '],
      PickUp: [],
      PutDown: ['Escape'],
      MoveUp: [],
      MoveDown: [],
      MoveStart: [],
      MoveEnd: [],
    };
    if (!kbdSortListOrientation) {
      return keys;
    }
    if (kbdSortListOrientation === 'vertical') {
      keys.MoveUp.push('ArrowUp', 'w');
      keys.MoveDown.push('ArrowDown', 's');
      keys.MoveStart.push('PageUp');
      keys.MoveEnd.push('PageDown');
      keys.PickUp.push('e');
      keys.PutDown.push('x');
    } else {
      keys.MoveUp.push('ArrowLeft', 'a');
      keys.MoveDown.push('ArrowRight', 'd');
      keys.MoveStart.push('Home');
      keys.MoveEnd.push('End');
      keys.PickUp.push('ArrowUp', 'w', 'e');
      keys.PutDown.push('ArrowDown', 's', 'x');
    }
    return {
      ...keys,
      ...this.#list()?.kbdSortKeyOverrides(),
    };
  });
  readonly #keyActionMap = computed<Map<string, KeyboardSortAction>>(() => {
    const keys = this.#keyCombinations();
    const map = new Map<string, KeyboardSortAction>();
    for (const action of ACTION_PRIORITY) {
      for (const key of keys[action]) {
        const normalized = normalizeChord(key);
        if (normalized && !map.has(normalized)) {
          map.set(normalized, action);
        }
      }
    }
    return map;
  });

  constructor() {
    const focusSub = this.#focusMonitor
      .monitor(this.elementRef, true)
      .subscribe((origin) => {
        if (origin === null || !this.#isSortTarget(this.#doc.activeElement)) {
          if (origin === null && this.#list()?.hasPendingFocusRestore()) {
            return;
          }
          this.#focusOrigin.set(null);
          this.deactivate();
          this.focused.set(false);
          return;
        }
        this.#focusOrigin.set(origin);
        if (this.isDisabled()) {
          return;
        }
        this.#list()?.syncActiveIndex(this.position());
        if (this.#isKeyboardOrProgramOrigin(origin)) {
          if (!this.activated()) {
            this.focused.set(true);
          }
        } else {
          this.deactivate();
          this.focused.set(false);
        }
      });
    this.#destroyRef.onDestroy(() => {
      focusSub.unsubscribe();
      this.#focusMonitor.stopMonitoring(this.elementRef);
    });
    effect(() => {
      if (this.isDisabled()) {
        this.deactivate();
        this.focused.set(false);
      }
    });
    effect(() => {
      this.kbdSortItemActivated.emit(this.activated());
      this.kbdSortItemFocused.emit(this.focused());
    });
  }

  /**
   * @deprecated Focus is now managed via Angular CDK `FocusMonitor`.
   * Kept as a compatibility shim; will be removed in the next major version.
   */
  public onFocus(): void {
    if (!this.activated() && !this.isDisabled()) {
      this.focused.set(true);
    }
  }

  /**
   * Exits keyboard-focused/activated state when a real mouse or touch
   * interaction lands on an already-focused item (where native `focus` does
   * not re-fire, so `FocusMonitor` does not emit).
   * @internal
   */
  public onPointerDown(): void {
    const modality = this.#inputModalityDetector.mostRecentModality;
    if (modality === 'mouse' || modality === 'touch') {
      this.#focusOrigin.set(modality);
      if (!this.isDisabled()) {
        this.#list()?.syncActiveIndex(this.position());
      }
      if (this.activated() || this.focused()) {
        this.deactivate();
        this.focused.set(false);
      }
    }
  }

  public focus(origin?: FocusOrigin): void {
    if (!this.#isKeyboardOrProgramOrigin(origin) || this.isDisabled()) {
      return;
    }
    this.#focusOrigin.set(origin);
    if (!this.activated()) {
      this.focused.set(true);
    }
    const activeElement = this.#doc.activeElement;
    if (
      activeElement instanceof HTMLElement &&
      this.elementRef.nativeElement.contains(activeElement) &&
      this.#isSortTarget(activeElement)
    ) {
      this.#focusMonitor.focusVia(activeElement, origin);
      return;
    }
    const target =
      this.handles()[0]?.elementRef.nativeElement ??
      this.elementRef.nativeElement;
    this.#focusMonitor.focusVia(target, origin);
  }

  public onFocusOut($event?: FocusEvent): void {
    const relatedTarget = $event?.relatedTarget;
    if (
      relatedTarget instanceof Node &&
      this.elementRef.nativeElement.contains(relatedTarget) &&
      this.#isSortTarget(relatedTarget)
    ) {
      return;
    }
    if (this.#isPendingFocusRestoreBlur($event)) {
      // The reorder this item just performed may have blurred it as a side
      // effect of Angular's DOM reconciliation, not a real focus-out.
      return;
    }
    this.#list()?.cancelPendingFocusRestore();
    this.#focusOrigin.set(null);
    if (this.activated()) {
      this.deactivate();
    }
    if (this.focused()) {
      this.focused.set(false);
    }
  }

  /**
   * While a reorder's focus restoration is pending, a native `focusout`
   * with no `relatedTarget` (or one of `document.body`) is Angular
   * detaching and reattaching this item's DOM node, not a real focus
   * change — the browser parks focus on `<body>` when a focused node is
   * removed. A `relatedTarget` naming another element is a genuine
   * focus-out (e.g. Tab, or a click elsewhere) and must still be handled,
   * even mid-restore.
   */
  #isPendingFocusRestoreBlur($event?: FocusEvent): boolean {
    if (!this.#list()?.hasPendingFocusRestore()) {
      return false;
    }
    const relatedTarget = $event?.relatedTarget as Node | null | undefined;
    return !relatedTarget || relatedTarget === this.#doc.body;
  }

  public onKeydown($event: KeyboardEvent): void {
    if (
      this.isDisabled() ||
      (!this.activated() && !this.#isSortTarget($event.target)) ||
      (!this.activated() && !this.focused() && this.#focusOrigin() === null)
    ) {
      return;
    }
    const keyActionMap = this.#keyActionMap();
    let action: KeyboardSortAction | undefined;
    for (const chord of keyboardEventToChords($event)) {
      action = keyActionMap.get(chord);
      if (action) {
        break;
      }
    }
    if (!action) {
      return;
    }
    $event.preventDefault();
    $event.stopPropagation();
    if (!this.#isKeyboardOrProgramOrigin(this.#focusOrigin())) {
      this.#focusOrigin.set('keyboard');
    }
    const activated = this.activated();
    switch (action) {
      case 'Toggle':
        this.toggleActivated();
        break;
      case 'MoveUp':
        if (activated) {
          this.moveUp();
        } else {
          this.#list()?.focusPreviousItem(this);
        }
        break;
      case 'MoveDown':
        if (activated) {
          this.moveDown();
        } else {
          this.#list()?.focusNextItem(this);
        }
        break;
      case 'MoveStart':
        if (activated) {
          this.moveToStart();
        } else {
          this.#list()?.focusFirstItem();
        }
        break;
      case 'MoveEnd':
        if (activated) {
          this.moveToEnd();
        } else {
          this.#list()?.focusLastItem();
        }
        break;
      case 'PickUp':
        if (!activated) {
          this.activate();
        }
        break;
      case 'PutDown':
        if (activated) {
          this.activated.set(false);
          this.focus('keyboard');
        }
        break;
    }
  }

  public toggleActivated() {
    if (this.activated() || this.focused() || this.#focusOrigin() !== null) {
      if (this.activated()) {
        this.deactivate();
        this.focused.set(true);
      } else {
        this.activate();
      }
    }
  }

  #isKeyboardOrProgramOrigin(
    origin: FocusOrigin | undefined
  ): origin is 'keyboard' | 'program' {
    return origin === 'keyboard' || origin === 'program';
  }

  #isSortTarget(target: EventTarget | null): boolean {
    if (!target || target === this.elementRef.nativeElement) {
      return true;
    }
    if (!(target instanceof Element)) {
      return false;
    }
    const handles = this.handles();
    if (handles.length > 0) {
      return handles.some((handle) =>
        handle.elementRef.nativeElement.contains(target)
      );
    }
    const interactive = target.closest(INTERACTIVE_DESCENDANT_SELECTOR);
    return !interactive || interactive === this.elementRef.nativeElement;
  }

  public activate() {
    if (!this.activated() && !this.isDisabled()) {
      this.#list()?.deactivateAll(this.position());
      this.activated.set(true);
    }
  }

  public deactivate() {
    this.activated.set(false);
  }

  public moveUp(): boolean {
    return (
      this.activated() && !this.isDisabled() && !!this.#list()?.moveItemUp(this)
    );
  }

  public moveDown(): boolean {
    return (
      this.activated() &&
      !this.isDisabled() &&
      !!this.#list()?.moveItemDown(this)
    );
  }

  public moveToStart(): boolean {
    return (
      this.activated() &&
      !this.isDisabled() &&
      !!this.#list()?.moveItemToStart(this)
    );
  }

  public moveToEnd(): boolean {
    return (
      this.activated() &&
      !this.isDisabled() &&
      !!this.#list()?.moveItemToEnd(this)
    );
  }
}
