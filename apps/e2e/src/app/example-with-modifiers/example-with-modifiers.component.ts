import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  model,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { MatTooltip } from '@angular/material/tooltip';
import {
  KeyboardSortItemDirective,
  KeyboardSortItemIfActiveDirective,
  KeyboardSortItemIfFocusedDirective,
  KeyboardSortKeysInterface,
  KeyboardSortListDirective,
} from 'ng-keyboard-sort';

export interface Planet {
  name: string;
  symbol: string;
  distanceAu: string;
  order: number;
}

const INITIAL_PLANETS: readonly Planet[] = [
  { name: 'Earth', symbol: '⊕', distanceAu: '1.00 AU', order: 3 },
  { name: 'Jupiter', symbol: '♃', distanceAu: '5.20 AU', order: 5 },
  { name: 'Mars', symbol: '♂', distanceAu: '1.52 AU', order: 4 },
  { name: 'Mercury', symbol: '☿', distanceAu: '0.39 AU', order: 1 },
  { name: 'Neptune', symbol: '♆', distanceAu: '30.05 AU', order: 8 },
  { name: 'Saturn', symbol: '♄', distanceAu: '9.58 AU', order: 6 },
  { name: 'Uranus', symbol: '♅', distanceAu: '19.20 AU', order: 7 },
  { name: 'Venus', symbol: '♀', distanceAu: '0.72 AU', order: 2 },
];

@Component({
  selector: 'app-example-with-modifiers',
  templateUrl: './example-with-modifiers.component.html',
  styleUrl: './example-with-modifiers.component.css',
  imports: [
    CdkDrag,
    CdkDropList,
    MatTooltip,
    KeyboardSortListDirective,
    KeyboardSortItemDirective,
    KeyboardSortItemIfActiveDirective,
    KeyboardSortItemIfFocusedDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onWindowKeydown($event)',
    '(window:keyup)': 'onWindowKeyup($event)',
    '(window:blur)': 'altPressed.set(false)',
  },
})
export class ExampleWithModifiersComponent {
  public readonly planets = model<Planet[]>([...INITIAL_PLANETS]);

  public readonly keyOverrides: Partial<KeyboardSortKeysInterface> = {
    Toggle: ['Alt+Enter', 'Alt+Space'],
    PickUp: ['Alt+e'],
    PutDown: ['Escape', 'Alt+x'],
    MoveUp: ['Alt+ArrowUp', 'Alt+w'],
    MoveDown: ['Alt+ArrowDown', 'Alt+s'],
    MoveStart: ['Alt+PageUp'],
    MoveEnd: ['Alt+PageDown'],
  };

  protected readonly altPressed = signal(false);

  protected readonly isInOrbitalOrder = computed(() =>
    this.planets().every((planet, index) => planet.order === index + 1)
  );

  private readonly list = viewChild(KeyboardSortListDirective);
  private readonly items = viewChildren(KeyboardSortItemDirective);
  private readonly tooltips = viewChildren(MatTooltip);

  constructor() {
    effect(() => {
      const alt = this.altPressed();
      const tooltips = this.tooltips();
      const activeIndex = this.list()?.activeIndex() ?? 0;
      // Track activation changes so the tooltip updates its message in place
      // when an item is grabbed or dropped while Alt is still held.
      this.items().some((item) => item.activated());

      tooltips.forEach((tooltip, index) => {
        tooltip.disabled = !alt || index !== activeIndex;
        if (!tooltip.disabled) {
          tooltip.show(0);
        } else {
          tooltip.hide(0);
        }
      });
    });
  }

  public drop($event: CdkDragDrop<Planet[]>): void {
    const updated = [...this.planets()];
    moveItemInArray(updated, $event.previousIndex, $event.currentIndex);
    this.planets.set(updated);
  }

  public resetOrder(): void {
    this.planets.set([...INITIAL_PLANETS]);
  }

  protected tooltipFor(item: KeyboardSortItemDirective): string {
    return item.activated()
      ? 'Alt+↑/↓ move · Alt+PgUp/PgDn start/end · Alt+Enter or Esc drop'
      : 'Alt+Enter or Alt+Space grab · Alt+↑/↓ navigate';
  }

  protected onWindowKeydown(event: KeyboardEvent): void {
    if (event.key === 'Alt') {
      this.altPressed.set(true);
    }
  }

  protected onWindowKeyup(event: KeyboardEvent): void {
    if (event.key === 'Alt') {
      this.altPressed.set(false);
    }
  }
}

export default ExampleWithModifiersComponent;
