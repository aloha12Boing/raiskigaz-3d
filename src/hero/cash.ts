// Doodle money for the first screen: an invented note and coin in the marker hand (no real banknote's design).
// The page uses the paths for the notes that flutter down behind the text (SVG), and the 3D stage draws the same
// paths onto a small canvas for the notes that fly around the bottles.

/** A note in a 200 x 100 box: a wobbly edge, an oval, corner ticks and a mark. */
export const NOTE_EDGE = 'M8 9C52 5 121 8 192 6c3 24 1 55 2 86-58 4-121 1-187 3C5 66 7 37 8 9Z';
export const NOTE_LINES = [
  'M100 22c22-1 34 12 34 28s-13 29-35 29-33-13-33-29 12-27 34-28Z',   // oval
  'M20 20l16 1M164 80l16-1M20 80l14-1M166 20l15 1',                       // corner ticks
  'M24 44v14M176 42v15'
];
/** "лв" for the middle of a note. */
export const MARK_LV = 'M82 62l6-24h10v24M105 38v24M105 38h7c7 0 7 11 0 11h-7M112 49c9 0 9 13 0 13h-7';
/** "€" for the middle of a note. */
export const MARK_EUR = 'M112 40c-14-9-28 0-28 10s14 19 28 10M76 46h24M76 54h22';
/** A coin in a 100 x 100 box. */
export const COIN_EDGE = 'M50 6c26-1 44 18 44 43S76 94 50 94 6 76 6 50 24 7 50 6Z';
export const COIN_LINES = ['M50 16c20 0 34 14 34 33S70 84 50 84 16 70 16 50 31 16 50 16Z', 'M62 38c-12-8-24 0-24 12s12 20 24 12M30 46h22M30 54h20'];
