export interface PlanetData {
  name: string;
  color: string;
  /** Visual display radius in px (at reference scale) */
  radius: number;
  /** 1 = Mercury (closest to Sun), 8 = Neptune */
  order: number;
}

export const PLANETS: PlanetData[] = [
  { name: "Mercury", color: "#b5b5b5", radius: 5,  order: 1 },
  { name: "Venus",   color: "#e8cda0", radius: 9,  order: 2 },
  { name: "Earth",   color: "#4a90d9", radius: 10, order: 3 },
  { name: "Mars",    color: "#c1440e", radius: 7,  order: 4 },
  { name: "Jupiter", color: "#c88b3a", radius: 20, order: 5 },
  { name: "Saturn",  color: "#e4d191", radius: 16, order: 6 },
  { name: "Uranus",  color: "#7de8e8", radius: 13, order: 7 },
  { name: "Neptune", color: "#3f54ba", radius: 12, order: 8 },
];
