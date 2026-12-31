import { isHomeSystem } from './isHomeSystem';

describe('isHomeSystem', () => {
  it('matches by system name, ignoring case and spaces', () => {
    expect(isHomeSystem(' j100001 ', 'J100001')).toBe(true);
    expect(isHomeSystem('J100001, Jita', 'Jita')).toBe(true);
  });

  it('does not match partial names or an empty setting', () => {
    expect(isHomeSystem('J100001', 'J10000')).toBe(false);
    expect(isHomeSystem('', 'J100001')).toBe(false);
    expect(isHomeSystem(undefined, 'J100001')).toBe(false);
    expect(isHomeSystem('J100001,', null)).toBe(false);
  });
});
