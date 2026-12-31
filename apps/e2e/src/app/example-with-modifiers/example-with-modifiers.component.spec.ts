import { beforeEach, describe, expect, it } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import {
  ExampleWithModifiersComponent,
  Planet,
} from './example-with-modifiers.component';

describe('ExampleWithModifiersComponent', () => {
  let component: ExampleWithModifiersComponent;
  let fixture: ComponentFixture<ExampleWithModifiersComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ExampleWithModifiersComponent],
    });

    fixture = TestBed.createComponent(ExampleWithModifiersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reorder planets on drop and reset to alphabetical order', () => {
    const first = component.planets()[0];
    const second = component.planets()[1];
    component.drop({
      previousIndex: 0,
      currentIndex: 1,
    } as CdkDragDrop<Planet[]>);
    expect(component.planets()[0]).toEqual(second);
    expect(component.planets()[1]).toEqual(first);

    component.resetOrder();
    expect(component.planets()[0]).toEqual(first);
  });

  it('should reveal hint tooltip when Alt is pressed and hide when released', async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.mat-mdc-tooltip')).toBeTruthy();

    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.mat-mdc-tooltip')).toBeNull();
  });
});
