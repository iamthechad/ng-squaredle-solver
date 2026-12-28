import { validateBoard } from './validate-board';

describe('validateBoard', () => {
  it.each(['abc-def-ghi', 'ab@-def-g@i'])('accepts a minimum-size board %s', board => {
    expect(validateBoard(board)).toBeUndefined();
  });

  it.each(['a', 'ab-cd'])('reports a size error for a small square %s', board => {
    expect(validateBoard(board)).toBe('size');
  });

  it.each(['abc-de-ghi', 'abc-def-', 'abcd-efgh-ijkl'])('rejects a non-square board %s', board => {
    expect(validateBoard(board)).toBe('invalid');
  });
});
