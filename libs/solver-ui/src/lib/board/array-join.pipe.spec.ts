import { ArrayJoinPipe } from './array-join.pipe';

describe('ArrayJoinPipe', () => {
  const pipe = new ArrayJoinPipe();

  it('separates words with a comma and space by default', () => {
    expect(pipe.transform(['east', 'stone'])).toBe('east, stone');
  });

  it('uses a custom separator between words', () => {
    expect(pipe.transform(['east', 'stone'], ' / ')).toBe('east / stone');
  });

  it('returns an empty string for no words', () => {
    expect(pipe.transform([])).toBe('');
  });
});
