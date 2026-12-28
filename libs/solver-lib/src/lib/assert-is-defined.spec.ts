import { assertIsDefined } from './assert-is-defined';

describe('assertIsDefined', () => {
  it.each([null, undefined])('rejects %s', value => {
    expect(() => assertIsDefined(value)).toThrow('Expected value to be defined');
  });

  it.each([false, 0, ''])('accepts defined falsy values such as %p', value => {
    expect(() => assertIsDefined(value)).not.toThrow();
  });
});
