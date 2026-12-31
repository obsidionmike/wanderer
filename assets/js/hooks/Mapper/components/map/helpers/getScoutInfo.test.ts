import { getScoutInfo } from './getScoutInfo';

const info = (extra = {}) =>
  JSON.stringify({ source: 'eve_scout', id: '1', signature: 'CWZ-392', far_signature: 'JGC-270', ...extra });

describe('getScoutInfo', () => {
  it('shows the Thera side signature with the rest in the description', () => {
    expect(getScoutInfo(info({ wormhole_type: 'U210' }))).toEqual({
      label: 'CWZ',
      description: 'EVE Scout: Thera side CWZ-392, other side JGC-270, U210',
    });
  });

  it('leaves out details EVE Scout does not have', () => {
    expect(getScoutInfo(info({ far_signature: null }))?.description).toBe('EVE Scout: Thera side CWZ-392');
    expect(getScoutInfo(info({ signature: null }))).toBeNull();
  });

  it('ignores connections that did not come from EVE Scout', () => {
    expect(getScoutInfo(undefined)).toBeNull();
    expect(getScoutInfo('a note, not JSON')).toBeNull();
    expect(getScoutInfo('{"source":"someone_else","signature":"ABC-123"}')).toBeNull();
    expect(getScoutInfo('null')).toBeNull();
  });
});
