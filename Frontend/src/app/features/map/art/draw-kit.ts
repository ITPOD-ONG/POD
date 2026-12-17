/* Drawing helpers shared by the map illustrations (the prototype's art/draw-kit.js): pure string builders. */

/** Rounds to one decimal. SVG coordinates go through it so the markup stays short and identical between renders. */
export const rd = (n: number): number => Math.round(n * 10) / 10;

/** SVG gradient stops from [offset, colour, opacity?] triples. */
export const gStops = (stops: readonly (readonly [number | string, string, number?])[]): string =>
  stops
    .map(
      ([o, c, a]) =>
        `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`,
    )
    .join('');

/** Five-point star path centred on 0,0 (radius 8.4): checkpoints, the bridge keystone and nameplate badges. */
export const STAR_D =
  'M0 -8.4 2.5 -2.9 8.4 -2.4 3.9 1.5 5.2 7.4 0 4.4 -5.2 7.4 -3.9 1.5 -8.4 -2.4 -2.5 -2.9Z';
