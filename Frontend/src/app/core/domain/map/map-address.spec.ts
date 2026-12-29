import { addressOf, MAP_TABS, placeAt, type MapPlace } from './map-address';

describe('map addresses', () => {
  it.each([
    ['/worlds', { world: null }],
    ['/ro-zero/learn', { world: 'ro0', tab: 'learn' }],
    ['/ro-zero/practice', { world: 'ro0', tab: 'practice' }],
    ['/ro-zero/podi', { world: 'ro0', tab: 'podi' }],
    ['/ro-zero/opportunities', { world: 'ro0', tab: 'opps' }],
    ['/ro-zero/social', { world: 'ro0', tab: 'social' }],
  ] as const satisfies readonly (readonly [string, MapPlace])[])('%s', (address, place) => {
    expect(addressOf(place)).toBe(address);
    expect(placeAt(address.slice(1).split('/'))).toEqual(place);
  });

  it('gives every tab an address of its own', () => {
    expect(new Set(MAP_TABS.map((tab) => addressOf({ world: 'ro0', tab }))).size).toBe(
      MAP_TABS.length,
    );
  });

  it.each([
    [],
    ['map'],
    ['ro-zero'],
    ['ro-zero', 'opps'],
    // The Social tab's former address is not a place: the routes lead it to the new one (D-072).
    ['ro-zero', 'profile'],
    ['ro-zero', 'Learn'],
    ['ro-zero', 'learn', 'l4'],
    ['worlds', 'learn'],
    ['school', 'learn'],
    ['ro0', 'learn'],
  ])('names no place for %j', (...segments) => {
    expect(placeAt(segments)).toBeNull();
  });
});
