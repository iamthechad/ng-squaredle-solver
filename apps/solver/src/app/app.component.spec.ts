import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  it('renders the solver form and about panel', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent, NoopAnimationsModule] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('mt-board input')).toBeTruthy();
    expect(root.querySelector('mt-about')).toBeTruthy();
  });
});
