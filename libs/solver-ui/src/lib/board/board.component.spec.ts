import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { BoardComponent } from './board.component';

describe('BoardComponent', () => {
  let fixture: ComponentFixture<BoardComponent>;
  let root: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BoardComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(BoardComponent);
    root = fixture.nativeElement;
    fixture.detectChanges();
  });

  function submit(value: string): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').requestSubmit();
    fixture.detectChanges();
  }

  it.each([
    ['', 'Board value is required'],
    ['   ', 'Board value is required'],
    ['a', 'Minimum board size is 3'],
    ['ab-cd', 'Minimum board size is 3'],
    ['abc-def-gh', 'Board is not a square'],
  ])('rejects "%s" without showing results', (value, message) => {
    submit(value);
    expect(root.querySelector('mat-error')?.textContent).toContain(message);
    expect(root.querySelector('.results')).toBeNull();
  });

  it('trims and lowercases a valid board and displays its answers', () => {
    submit('  CCEA-OTOR-BBSN-LEVE  ');
    expect(root.querySelector('mat-error')).toBeNull();
    expect(root.querySelector('.results h3')?.textContent).toContain('150 words');
    expect(root.querySelector('.results')?.textContent).toMatch(/\bstone\b/);
  });
});
