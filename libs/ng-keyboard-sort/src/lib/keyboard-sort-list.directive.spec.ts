import { describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Component, signal, viewChild } from '@angular/core';
import { FocusMonitor } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { KeyboardSortListFixtureComponent } from './fixtures/keyboard-sort-list-fixture.component';
import { KeyboardSortItemDirective } from './keyboard-sort-item.directive';
import { KeyboardSortListDirective } from './keyboard-sort-list.directive';
import { KeyboardSortListEmptyFixtureComponent } from './fixtures/keyboard-sort-list-empty-fixture.component';
import { KeyboardSortKeysInterface } from './keyboard-sort-keys.interface';

describe('ListDirective', () => {
  const getItem = (
    fixture: ComponentFixture<KeyboardSortListFixtureComponent>,
    index: number
  ): KeyboardSortItemDirective => {
    return fixture.componentInstance.items()[
      index
    ] as KeyboardSortItemDirective;
  };

  function setupTest(
    componentOverrides: Partial<{
      data: string[] | undefined;
      direction: 'horizontal' | 'vertical';
      disabled: boolean;
      keyOverrides: Partial<KeyboardSortKeysInterface>;
    }> = {}
  ): {
    fixture: ComponentFixture<KeyboardSortListFixtureComponent>;
    component: KeyboardSortListFixtureComponent;
  } {
    TestBed.configureTestingModule({
      imports: [KeyboardSortListFixtureComponent],
    });

    const fixture = TestBed.createComponent(KeyboardSortListFixtureComponent);
    const component = fixture.componentInstance;
    Object.entries(componentOverrides).forEach(([key, value]) => {
      fixture.componentRef.setInput(key, value);
    });
    fixture.detectChanges();

    return { fixture, component };
  }

  it('should create an instance', () => {
    const { component } = setupTest();
    expect(component).toBeTruthy();
  });

  it('should change focus', async () => {
    const { fixture, component } = setupTest();
    const list = component.list();
    list?.activateItem(0);
    const item = component.items()[0];
    expect(item?.activated()).toBe(true);
    fixture.debugElement
      .query(By.directive(KeyboardSortItemDirective))
      .triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'Enter' })
      );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(item?.activated()).toBe(false);
    component.activateLastItem();
    fixture.detectChanges();
    await fixture.whenStable();
    const last = component.items().slice().pop();
    expect(last).toBeTruthy();
    expect(last?.activated()).toBe(true);
    expect(last?.focused()).toBe(false);
  });

  it('should change orientation', async () => {
    const { fixture, component } = setupTest();
    component.direction.set('vertical');
    fixture.detectChanges();
    await fixture.whenStable();
    getItem(fixture, 2).activate();
    fixture.detectChanges();
    await fixture.whenStable();
    component.direction.set('horizontal');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.debugElement
      .queryAll(By.directive(KeyboardSortItemDirective))[2]
      .triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'ArrowLeft' })
      );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 1).activated()).toBe(true);
    fixture.debugElement
      .queryAll(By.directive(KeyboardSortItemDirective))[1]
      .triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'Enter' })
      );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 1).activated()).toBe(false);
    expect(getItem(fixture, 1).focused()).toBe(true);
    expect(component.data()).toEqual(['Item 1', 'Item 3', 'Item 2']);
    component.list()?.focusNextItem(getItem(fixture, 2));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(
      fixture.nativeElement
        .querySelector('li')
        .classList.contains('kbd-sort-item-focused')
    ).toBe(true);
  });

  it('should disable', async () => {
    const { fixture, component } = setupTest({
      disabled: true,
    });
    const list = component.list();
    const item = component.items()[0];
    expect(item).toBeTruthy();
    list?.activateItem(item as KeyboardSortItemDirective);
    expect(item?.activated()).toBe(false);
    // The roving tab stop never moves into a disabled widget, so
    // activating a disabled item leaves it unfocused.
    expect(item?.focused()).toBe(false);
    expect(
      fixture.nativeElement.querySelectorAll('[tabindex="-1"]').length
    ).toBe(4);
    expect(
      fixture.nativeElement.querySelectorAll('[tabindex="0"]').length
    ).toBe(0);
    component.disabled.set(false);
    expect(getItem(fixture, 0).focused()).toBe(false);
    component.list()?.deactivateAll();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 0).disabled).toBe(false);
    expect(getItem(fixture, 0).focused()).toBe(false);
    component.list()?.focusFirstItem();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 0).focused()).toBe(true);
    expect(component.list()?.moveItemUp(getItem(fixture, 0))).toBe(false);
    expect(component.list()?.moveItemUp(getItem(fixture, 2))).toBe(true);
    fixture.detectChanges();
    await fixture.whenStable();
    getItem(fixture, 0).focus('keyboard');
    component.list()?.focusPreviousItem(getItem(fixture, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 2).focused()).toBe(true);
  });

  it('skips disabled items and wraps in focusPreviousItem/focusNextItem', async () => {
    const { fixture, component } = setupTest();
    getItem(fixture, 1).kbdSortItemDisabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    component.list()?.focusNextItem(getItem(fixture, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 2).focused()).toBe(true);

    component.list()?.focusPreviousItem(getItem(fixture, 2));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 0).focused()).toBe(true);
  });

  it('no-ops focusPreviousItem/focusNextItem when every item is disabled', async () => {
    const { fixture, component } = setupTest();
    component.items().forEach((item) => item.kbdSortItemDisabled.set(true));
    fixture.detectChanges();
    await fixture.whenStable();

    component.list()?.focusNextItem(getItem(fixture, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(component.items().some((item) => item.focused())).toBe(false);
  });

  it('does not move the roving tab stop onto a disabled item via focusItem', async () => {
    const { fixture, component } = setupTest();
    getItem(fixture, 1).kbdSortItemDisabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    component.list()?.focusItem(1);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 1).focused()).toBe(false);
  });

  it('should move items', async () => {
    const { fixture, component } = setupTest();
    expect(component.items()?.length).toBe(3);
    expect(getItem(fixture, 0)).toBeTruthy();
    expect(
      getItem(fixture, 0).elementRef.nativeElement.textContent?.trim()
    ).toBe('Item 1');
    expect(
      getItem(fixture, 0).elementRef.nativeElement.getAttribute('tabindex')
    ).toBe('0');
    component.list()?.activateItem(getItem(fixture, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 0).activated()).toBe(true);
    expect(
      getItem(fixture, 0).elementRef.nativeElement.textContent?.trim()
    ).toBe('Item 1  Active');
    fixture.debugElement
      .queryAll(By.directive(KeyboardSortItemDirective))[0]
      .triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'ArrowRight' })
      );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getItem(fixture, 1).activated()).toBe(true);
    component.list()?.deactivateAll();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.debugElement
      .queryAll(By.directive(KeyboardSortItemDirective))[1]
      .triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'ArrowRight' })
      );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.debugElement
      .queryAll(By.directive(KeyboardSortItemDirective))[1]
      .triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'ArrowLeft' })
      );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(
      getItem(fixture, 0).elementRef.nativeElement.textContent?.trim()
    ).toBe('Item 2');
    expect(
      getItem(fixture, 1).elementRef.nativeElement.textContent?.trim()
    ).toBe('Item 1');
    expect(
      getItem(fixture, 2).elementRef.nativeElement.textContent?.trim()
    ).toBe('Item 3');
    expect(getItem(fixture, 0).activated()).toBe(false);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(getItem(fixture, 0).isDisabled()).toBe(true);
  });

  ['horizontal', 'vertical'].forEach((direction) => {
    const arrows =
      direction === 'horizontal'
        ? ['ArrowRight', 'ArrowLeft']
        : ['ArrowDown', 'ArrowUp'];
    const selectKeys =
      direction === 'vertical' ? ['x', 'e'] : ['ArrowDown', 'ArrowUp'];
    const startEndKeys =
      direction === 'vertical' ? ['PageUp', 'PageDown'] : ['Home', 'End'];

    describe(`with ${direction} orientation`, () => {
      it(`should move focus in ${direction} direction`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        expect(component.list()).toBeTruthy();
        getItem(fixture, 2).focus('keyboard');
        expect(getItem(fixture, 2).focused()).toBe(true);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 2).focused()).toBe(false);
        expect(getItem(fixture, 1).focused()).toBe(true);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[0] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 2).focused()).toBe(true);
      });

      it(`should move focus with arrow keys ${direction}ly`, async () => {
        const { fixture } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        const firstItem = fixture.componentInstance.items()[0];
        expect(firstItem).toBeTruthy();
        firstItem?.focus('keyboard');
        expect(firstItem?.activated()).toBe(false);
        expect(firstItem?.focused()).toBe(true);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 0).focused()).toBe(true);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[0]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[0] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 0).focused()).toBe(false);
        expect(getItem(fixture, 1).focused()).toBe(true);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 1).focused()).toBe(false);
        expect(getItem(fixture, 0).focused()).toBe(true);
      });

      it(`should move item up in ${direction} direction`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        expect(component.list()).toBeTruthy();
        const lastItem = getItem(fixture, 2);
        expect(lastItem).toBeTruthy();
        lastItem.focus('keyboard');
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: selectKeys[1] })
          );
        expect(lastItem.activated()).toBeTruthy();
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 1', 'Item 3', 'Item 2']);
        component.list()?.deactivateAll();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(lastItem.activated()).toBeFalsy();
        expect(lastItem.focused()).toBeFalsy();
        expect(component.drops).toEqual([
          {
            previousIndex: 2,
            currentIndex: 1,
          },
        ]);
      });

      it(`should move item up two steps in ${direction} direction`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        expect(component.list()).toBeTruthy();
        const lastItem = getItem(fixture, 2);
        expect(lastItem).toBeTruthy();
        lastItem.focus('keyboard');
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: selectKeys[1] })
          );
        expect(lastItem.activated()).toBe(true);
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 1', 'Item 3', 'Item 2']);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 3', 'Item 1', 'Item 2']);
        component.list()?.deactivateAll();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(lastItem.activated()).toBe(false);
        expect(lastItem.focused()).toBe(false);
        expect(component.drops).toEqual([
          {
            previousIndex: 2,
            currentIndex: 0,
          },
        ]);
      });

      it(`should move item down in ${direction} direction`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        expect(component.list()).toBeTruthy();
        const lastItem = getItem(fixture, 0);
        expect(lastItem).toBeTruthy();
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        component.list()?.moveItemDown(lastItem);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 2', 'Item 1', 'Item 3']);
      });

      it(`should move item 1 down in ${direction} direction with arrow keys`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        const element = (fixture.nativeElement as HTMLElement).querySelector(
          'li'
        );
        expect(element).toBeTruthy();
        expect(element?.textContent?.trim()).toBe('Item 1');
        expect(element?.classList.contains('kbd-sort-item')).toBe(true);
        component.list()?.focusFirstItem();
        fixture.debugElement
          .query(By.directive(KeyboardSortItemDirective))
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: 'Enter' })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(element?.classList.contains('kbd-sort-item-activated')).toBe(
          true
        );
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        fixture.debugElement
          .query(By.directive(KeyboardSortItemDirective))
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[0] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 2', 'Item 1', 'Item 3']);
      });

      it(`should move item 2 down in ${direction} direction with arrow keys`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        const element = (fixture.nativeElement as HTMLElement).querySelector(
          'li:nth-child(2)'
        );
        expect(element).toBeTruthy();
        expect(element?.textContent?.trim()).toBe('Item 2');
        expect(element?.classList.contains('kbd-sort-item')).toBe(true);
        component.list()?.focusItem(1);
        element?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(element?.classList.contains('kbd-sort-item-activated')).toBe(
          true
        );
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[0] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 1', 'Item 3', 'Item 2']);
      });

      it(`should move item 2 up in ${direction} direction with arrow keys`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        const element = (fixture.nativeElement as HTMLElement).querySelector(
          'li:nth-child(2)'
        );
        expect(element).toBeTruthy();
        component.list()?.focusItem(1);
        fixture.detectChanges();
        expect(element?.textContent?.trim()).toBe('Item 2  Focused');
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: selectKeys[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(element?.classList.contains('kbd-sort-item-activated')).toBe(
          true
        );
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 2', 'Item 1', 'Item 3']);
        fixture.detectChanges();
        await fixture.whenStable();
        const activeElement = (
          fixture.nativeElement as HTMLElement
        ).querySelector('li:nth-child(1)');
        expect(
          activeElement?.classList.contains('kbd-sort-item-activated')
        ).toBe(true);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[0]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: selectKeys[0] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(
          activeElement?.classList.contains('kbd-sort-item-activated')
        ).toBe(false);
      });

      it(`should move item 3 up in ${direction} direction with arrow keys`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        const element = (fixture.nativeElement as HTMLElement).querySelector(
          'li:nth-child(3)'
        );
        expect(element).toBeTruthy();
        expect(element?.textContent?.trim()).toBe('Item 3');
        component.list()?.focusItem(2);
        element?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(element?.classList.contains('kbd-sort-item-activated')).toBe(
          true
        );
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        element?.dispatchEvent(
          new KeyboardEvent('keydown', { key: arrows[1] })
        );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 1', 'Item 3', 'Item 2']);
      });

      it(`should move item 3 up two steps in ${direction} direction with arrow keys`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        const element = (fixture.nativeElement as HTMLElement).querySelector(
          'li:nth-child(3)'
        );
        expect(element).toBeTruthy();
        expect(element?.textContent?.trim()).toBe('Item 3');
        component.list()?.activateItem(2);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(element?.classList.contains('kbd-sort-item-activated')).toBe(
          true
        );
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[1]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[1] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 3', 'Item 1', 'Item 2']);
        component.list()?.deactivateAll();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 0).activated()).toBe(false);
        expect(component.drops).toEqual([
          {
            previousIndex: 2,
            currentIndex: 0,
          },
        ]);
        component.list()?.focusFirstItem();
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[0]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: 'Enter' })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        expect(getItem(fixture, 0).activated()).toBe(true);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[0]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: arrows[0] })
          );
        fixture.detectChanges();
        await fixture.whenStable();
        (fixture.nativeElement as HTMLElement)
          .querySelector('li:nth-child(2)')
          ?.dispatchEvent(new KeyboardEvent('keydown', { key: arrows[0] }));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);
        (fixture.nativeElement as HTMLElement)
          .querySelector('li:nth-child(3)')
          ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(component.drops).toEqual([
          {
            previousIndex: 2,
            currentIndex: 0,
          },
          {
            previousIndex: 0,
            currentIndex: 2,
          },
        ]);
      });

      it(`should skip to start and end positions in ${direction} direction with ${startEndKeys.join('/')} keys`, async () => {
        const { fixture, component } = setupTest({
          direction: direction as 'horizontal' | 'vertical',
        });
        component.list()?.focusFirstItem();
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[0]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: startEndKeys[1] })
          );
        fixture.detectChanges();
        expect(component.currentFocus()).toBe(2);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: 'Enter' })
          );
        fixture.detectChanges();
        expect(component.currentActive()).toBe(2);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: startEndKeys[0] })
          );
        fixture.detectChanges();
        expect(component.currentActive()).toBe(0);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[0]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: startEndKeys[1] })
          );
        fixture.detectChanges();
        expect(component.currentActive()).toBe(2);
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: 'Enter' })
          );
        fixture.debugElement
          .queryAll(By.directive(KeyboardSortItemDirective))[2]
          .triggerEventHandler(
            'keydown',
            new KeyboardEvent('keydown', { key: startEndKeys[0] })
          );
        fixture.detectChanges();
        expect(component.currentFocus()).toBe(0);
      });
    });
  });

  it('should deal with bad data', () => {
    const { fixture, component } = setupTest({
      data: undefined,
    });
    expect(component.items?.length).toBe(0);
    expect(
      component.list()?.moveItemDown({
        position: signal(1),
      } as unknown as KeyboardSortItemDirective)
    ).toBe(false);
    expect(
      component.list()?.moveItemUp({
        position: signal(1),
      } as unknown as KeyboardSortItemDirective)
    ).toBe(false);
    component.data.set(['One']);
    fixture.detectChanges();
  });

  it('should deal with empty list', () => {
    TestBed.configureTestingModule({
      imports: [KeyboardSortListEmptyFixtureComponent],
    });
    const fixture = TestBed.createComponent(
      KeyboardSortListEmptyFixtureComponent
    );
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
    fixture.detectChanges();
    expect(component.list()).toBeTruthy();
    component.list()?.focusPreviousItem({
      position: signal(1),
    } as unknown as KeyboardSortItemDirective);
    expect(
      component.list()?.moveItemDown({
        position: signal(1),
      } as unknown as KeyboardSortItemDirective)
    ).toBe(false);
    expect(
      component.list()?.moveItemUp({
        position: signal(1),
      } as unknown as KeyboardSortItemDirective)
    ).toBe(false);
  });

  describe('chord key overrides and exact modifier matching', () => {
    it('matches chord overrides only when exact modifiers are pressed', () => {
      const { fixture, component } = setupTest({
        keyOverrides: {
          Toggle: ['Ctrl+Shift+Space'],
          MoveDown: ['Alt+ArrowRight'],
          MoveUp: ['Alt+ArrowLeft'],
        },
      });
      component.list()?.focusFirstItem();
      fixture.detectChanges();

      const item0 = () =>
        fixture.debugElement.queryAll(
          By.directive(KeyboardSortItemDirective)
        )[0];

      // Missing modifier does not toggle and does not preventDefault
      const missingMod = new KeyboardEvent('keydown', {
        key: ' ',
        ctrlKey: true,
        cancelable: true,
      });
      const preventMissing = vi.spyOn(missingMod, 'preventDefault');
      item0().triggerEventHandler('keydown', missingMod);
      fixture.detectChanges();
      expect(component.currentActive()).toBe(-1);
      expect(preventMissing).not.toHaveBeenCalled();

      // Extra modifier does not toggle
      const extraMod = new KeyboardEvent('keydown', {
        key: ' ',
        ctrlKey: true,
        shiftKey: true,
        altKey: true,
        cancelable: true,
      });
      item0().triggerEventHandler('keydown', extraMod);
      fixture.detectChanges();
      expect(component.currentActive()).toBe(-1);

      // Exact chord toggles activation
      item0().triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', {
          key: ' ',
          ctrlKey: true,
          shiftKey: true,
        })
      );
      fixture.detectChanges();
      expect(component.currentActive()).toBe(0);

      // Unmodified ArrowRight does not move item when Alt+ArrowRight is required
      item0().triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'ArrowRight' })
      );
      fixture.detectChanges();
      expect(component.data()).toEqual(['Item 1', 'Item 2', 'Item 3']);

      // Exact Alt+ArrowRight moves item down
      item0().triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true })
      );
      fixture.detectChanges();
      expect(component.data()).toEqual(['Item 2', 'Item 1', 'Item 3']);
    });

    it('matches Caps Lock uppercase letter as unmodified while rejecting Shift+letter', () => {
      const { fixture, component } = setupTest();
      component.list()?.focusFirstItem();
      fixture.detectChanges();

      const item0 = () =>
        fixture.debugElement.queryAll(
          By.directive(KeyboardSortItemDirective)
        )[0];

      // Shift+d should not match unmodified 'd'
      item0().triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'D', shiftKey: true })
      );
      fixture.detectChanges();
      expect(component.currentFocus()).toBe(0);

      // Caps Lock 'D' (shiftKey: false) still matches unmodified 'd'
      item0().triggerEventHandler(
        'keydown',
        new KeyboardEvent('keydown', { key: 'D', shiftKey: false })
      );
      fixture.detectChanges();
      expect(component.currentFocus()).toBe(1);
    });

    it('supports macOS Option+letter chords via event.code fallback', () => {
      const { fixture, component } = setupTest({
        keyOverrides: {
          PickUp: ['Alt+e'],
        },
      });
      component.list()?.focusFirstItem();
      fixture.detectChanges();

      fixture.debugElement
        .queryAll(By.directive(KeyboardSortItemDirective))[0]
        .triggerEventHandler(
          'keydown',
          new KeyboardEvent('keydown', {
            key: 'Dead',
            code: 'KeyE',
            altKey: true,
          })
        );
      fixture.detectChanges();
      expect(component.currentActive()).toBe(0);
    });
  });

  describe('focus moving programmatically outside the list', () => {
    it('clears focused and activated state when an outside button is focused programmatically', async () => {
      const { fixture, component } = setupTest();
      const outsideButton = fixture.nativeElement.querySelector(
        'button'
      ) as HTMLButtonElement;

      component.list()?.activateItem(0);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(getItem(fixture, 0).activated()).toBe(true);
      expect(getItem(fixture, 0).focused()).toBe(false);

      outsideButton.focus();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(getItem(fixture, 0).activated()).toBe(false);
      expect(getItem(fixture, 0).focused()).toBe(false);
      expect(
        getItem(fixture, 0).elementRef.nativeElement.classList.contains(
          'kbd-sort-item-focused'
        )
      ).toBe(false);
    });

    it('clears stale focused state via document focusin fallback when focusout does not fire on the item', async () => {
      const { fixture } = setupTest();
      const outsideButton = fixture.nativeElement.querySelector(
        'button'
      ) as HTMLButtonElement;

      // Simulate an item marked focused without holding native DOM focus
      // (so focusing outside will not fire focusout on the item).
      getItem(fixture, 1).focused.set(true);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(getItem(fixture, 1).focused()).toBe(true);

      outsideButton.focus();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(getItem(fixture, 1).focused()).toBe(false);
      expect(
        getItem(fixture, 1).elementRef.nativeElement.classList.contains(
          'kbd-sort-item-focused'
        )
      ).toBe(false);
    });

    it('does not steal focus back after a reorder if focus moved to an outside button', async () => {
      const { fixture, component } = setupTest();
      const outsideButton = fixture.nativeElement.querySelector(
        'button'
      ) as HTMLButtonElement;

      component.list()?.activateItem(0);
      fixture.detectChanges();
      await fixture.whenStable();

      // Reorder queues #pendingFocusIndex; immediately focus outside before
      // the restoration effect flushes.
      component.list()?.moveItemDown(getItem(fixture, 0));
      outsideButton.focus();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.activeElement).toBe(outsideButton);
      expect(component.items().some((item) => item.focused())).toBe(false);
      expect(component.items().some((item) => item.activated())).toBe(false);
    });
  });

  describe('no-op drop suppression, whitespace clicks, and CdkDropList sync', () => {
    it('does not emit kbdSortDrop when an item is activated and deactivated without moving', async () => {
      const { fixture, component } = setupTest();

      component.list()?.activateItem(0);
      fixture.detectChanges();
      await fixture.whenStable();

      fixture.debugElement
        .queryAll(By.directive(KeyboardSortItemDirective))[0]
        .triggerEventHandler(
          'keydown',
          new KeyboardEvent('keydown', { key: 'Enter' })
        );
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.drops).toEqual([]);

      component.list()?.activateItem(1);
      fixture.detectChanges();
      await fixture.whenStable();

      fixture.debugElement
        .queryAll(By.directive(KeyboardSortItemDirective))[1]
        .triggerEventHandler(
          'keydown',
          new KeyboardEvent('keydown', { key: 'Escape' })
        );
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.drops).toEqual([]);
    });

    it('does not emit kbdSortDrop when an item is moved and returned to its starting index', async () => {
      const { fixture, component } = setupTest();

      component.list()?.activateItem(0);
      fixture.detectChanges();
      await fixture.whenStable();

      component.list()?.moveItemDown(getItem(fixture, 0));
      fixture.detectChanges();
      await fixture.whenStable();

      component.list()?.moveItemUp(getItem(fixture, 1));
      fixture.detectChanges();
      await fixture.whenStable();

      component.list()?.deactivateAll();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.drops).toEqual([]);
    });

    it('updates roving activeIndex when an item receives mouse focus without setting focused', async () => {
      const { fixture, component } = setupTest();
      const focusMonitor = TestBed.inject(FocusMonitor);

      focusMonitor.focusVia(
        getItem(fixture, 2).elementRef.nativeElement,
        'mouse'
      );
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.list()?.activeIndex()).toBe(2);
      expect(getItem(fixture, 2).focused()).toBe(false);
    });

    it('ignores direct mouse focus on the list host element while preserving programmatic list.focus()', async () => {
      const { fixture, component } = setupTest();
      const ul = fixture.nativeElement.querySelector('ul') as HTMLUListElement;

      ul.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true, buttons: 1, detail: 1 })
      );
      ul.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.items().some((item) => item.focused())).toBe(false);

      ul.blur();
      ul.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(getItem(fixture, 0).focused()).toBe(true);
    });

    it('does not leave a stale host-focus guard after a non-focusing pointer interaction on the list host', async () => {
      const { fixture } = setupTest();
      const ul = fixture.nativeElement.querySelector('ul') as HTMLUListElement;

      // Simulate a pointerdown on <ul> padding that does not trigger focus (e.g. touch-scroll)
      ul.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true, buttons: 1, detail: 1 })
      );
      await new Promise((resolve) => setTimeout(resolve, 0));

      // A later programmatic list.focus() must still focus the active item
      ul.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(getItem(fixture, 0).focused()).toBe(true);
    });

    it('syncs activeIndex when a co-located CdkDropList emits dropped inside container', async () => {
      @Component({
        template: `
          <ul
            cdkDropList
            kbdSortList
            [cdkDropListData]="items()"
            [(kbdSortListData)]="items">
            @for (item of items(); track item; let i = $index) {
              <li cdkDrag [kbdSortItem]="i">{{ item }}</li>
            }
          </ul>
        `,
        imports: [
          CdkDropList,
          CdkDrag,
          KeyboardSortListDirective,
          KeyboardSortItemDirective,
        ],
      })
      class CdkDropHostComponent {
        public readonly items = signal(['A', 'B', 'C']);
        public readonly dropList = viewChild(CdkDropList);
        public readonly sortList = viewChild(KeyboardSortListDirective);
      }

      TestBed.configureTestingModule({
        imports: [CdkDropHostComponent],
      });
      const fixture = TestBed.createComponent(CdkDropHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();

      const dropList = fixture.componentInstance.dropList() as CdkDropList;
      const sortList = fixture.componentInstance
        .sortList() as KeyboardSortListDirective<string[]>;

      expect(sortList.activeIndex()).toBe(0);

      dropList.dropped.emit({
        previousIndex: 0,
        currentIndex: 2,
        container: dropList,
        previousContainer: dropList,
        isPointerOverContainer: true,
      } as CdkDragDrop<string[]>);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(sortList.activeIndex()).toBe(2);

      // Dropped outside container should not change activeIndex
      dropList.dropped.emit({
        previousIndex: 2,
        currentIndex: 0,
        container: dropList,
        previousContainer: dropList,
        isPointerOverContainer: false,
      } as CdkDragDrop<string[]>);
      fixture.detectChanges();
      expect(sortList.activeIndex()).toBe(2);

      // No-op mouse drop (same index) should not change activeIndex
      dropList.dropped.emit({
        previousIndex: 1,
        currentIndex: 1,
        container: dropList,
        previousContainer: dropList,
        isPointerOverContainer: true,
      } as CdkDragDrop<string[]>);
      fixture.detectChanges();
      expect(sortList.activeIndex()).toBe(2);
    });
  });
});
