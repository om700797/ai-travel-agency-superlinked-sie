/**
 * One palette for the hero art, shared by the WebGL scene and its SVG poster:
 * pink is the site accent, green the secondary, silver the neutral surface.
 * Nothing here is gold or yellow.
 */
export const HERO_HEX = {
  pink: 0xd4006f,
  pinkRim: 0xffc9e2,
  green: 0x0b7a4b,
  silver: 0xc3ccd8,
  silverLine: 0xa9b3c1,
  silverWhite: 0xf2f5f9,
  globeBody: 0xeef2f7,
  ink: 0x1b1e24,
  inkDeep: 0x14161b,
  glass: 0xb9c6d6,
} as const;

export const HERO_CSS = {
  globeCore: "#fbfcfe",
  globeMid: "#e9eef5",
  globeEdge: "#c8d2e0",
  ringLight: "#ff4f9e",
  ringDark: "#a3005c",
  graticule: "#a9b3c1",
  arc: "#d4006f",
  arcDeep: "#a3005c",
  node: "#0b7a4b",
  shadow: "rgba(18,19,24,0.16)",
  bus: "#1b1e24",
  stripe: "#d4006f",
  planeBody: "#f2f5f9",
} as const;
