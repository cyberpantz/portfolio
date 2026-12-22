/**
 * The world reaches all the way round the viewer, who can turn freely.
 *
 * GROUND_R stops just inside the sky spheres (radius 500), so the ground meets
 * the sky at the horizon in every direction instead of ending in an edge.
 */
export const GROUND_R = 470;

/** Headings for repeating a set that was built facing -z. */
export const TURNS = {
  four: [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2],
  three: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
  two: [0, Math.PI],
} as const;
