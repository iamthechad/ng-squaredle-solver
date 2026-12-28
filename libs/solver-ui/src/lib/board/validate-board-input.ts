import { AbstractControl, ValidationErrors } from '@angular/forms';
import { validateBoard } from '@ng-squaredle-solver/solver-lib';

export function validateBoardInput(control: AbstractControl<string>): ValidationErrors | null {
  const boardString = control.value.trim();
  if (!boardString) {
    return { required: true };
  }

  const error = validateBoard(boardString);

  return error ? { [error]: true } : null;
}
