import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';

import { AboutComponent } from './about.component';
import { AboutDialogComponent } from './dialog/about-dialog.component';

describe('AboutComponent', () => {
  it('opens the About dialog from the help button', () => {
    const open = jest.fn();
    TestBed.configureTestingModule({
      imports: [AboutComponent],
    }).overrideProvider(MatDialog, { useValue: { open } });
    const fixture = TestBed.createComponent(AboutComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button').click();

    expect(open).toHaveBeenCalledWith(AboutDialogComponent);
  });
});
