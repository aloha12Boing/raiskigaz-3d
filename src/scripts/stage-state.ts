// Scroll state shared by the page script (which measures the DOM) and the 3D stage (which reads it every frame).
export const S = {
  /** Release of the first screen, 0..1: the left bottle lifts and tumbles into the first chapter, the right one leaves to the right, marigold sprays over the wall. */
  hero: 0,
  /** Position in the travel in chapters: 1.5 is halfway through the second bottle's chapter. */
  cf: 0,
  /** Chapter on stage. */
  chapter: 0,
  /** Wholesale, 0..1: the four bottles become the front rank and the rest drop in behind. */
  build: 0,
  /** Pointer, -1..1. */
  px: 0,
  py: 0,
  /** Scroll speed in screens per second, smoothed. */
  vel: 0,
  /** False once a solid section covers the stage, so the 3D loop can stop. */
  live: true,
  /** True when the 3D stage is the one drawing the bottles. */
  stage: false,

  // Layout boxes from the page, in px from the top-left of the screen. The 3D stage draws into them,
  // so the picture is laid out by the same CSS at every screen size.
  /** Where the first screen's left bottle (the 2000G) stands (follows the page). `w` is the room it has from side to side. */
  zHero: { cx: 0, top: 0, bottom: 0, w: 0 },
  /** The same for the first screen's right bottle (the Carbon 1400G). */
  zHero2: { cx: 0, top: 0, bottom: 0, w: 0 },
  /** The travelling bottle's box once it is stuck under the top bar. */
  zTravel: { cx: 0, top: 0, h: 0 },
  /** The pallet's box in the flowing layout (follows the page); null when the wide, pinned layout places it. */
  zWs: null as null | { cx: number; top: number; bottom: number }
};
