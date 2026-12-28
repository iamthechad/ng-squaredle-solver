import { Component } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'mt-about-dialog',
  templateUrl: './about-dialog.component.html',
  imports: [MatDialogModule, MatButtonModule],
})
export class AboutDialogComponent {}
