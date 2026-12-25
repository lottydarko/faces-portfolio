// Canonical asset slots for HORTUS.
// Real uploaded files are wired below; pending attachments stay explicitly null
// so no placeholder video, cover redraw, or fake graphic is ever substituted.

export interface TextureMapSlot {
  id: string;
  colorUrl: string | null;
  normalUrl: string | null;
  roughnessUrl: string | null;
}

export interface StatueSlot {
  id: string;
  label: string;
  floorIndex: number; // 0 = Gate, 1..6 = Work Halls
  position: [number, number, number]; // Offset from floorY (floor deck sits at -1.46)
  rotationY: number;
  targetHeight: number; // Normalized model height in meters
  plinthHeight: number; // Tall plinth for busts, low plinth for full figures
  glbUrl: string | null; // Attach real GLB path when uploaded
}

export const COVER_SLOTS = {
  faces: '/assets/aistudio/faces-cover-art_82b3e161.jpg',
  // Official streaming cover (red field, white rearing horse, LEGACY AMERICANO lettering):
  // Set to '/assets/aistudio/legacy-americano-cover-spotify-640.jpg' once attached.
  legacyAmericanoSpotify: null as string | null,
  // Green hand on red background (never knot artwork):
  // Set to '/assets/aistudio/wicked-cover-green-hand.jpg' once attached.
  wicked: null as string | null,
};

export const VIDEO_SLOTS = {
  faces: '/assets/aistudio/faces-reel-01-skies_d584b4d7.mp4',
  stuckInTheWind: '/assets/aistudio/stuck-in-the-wind-film_568cc03b.mp4',
  legacyAmericano: '/assets/aistudio/legacy-americano-film_2d1cc367.mp4',
  ninetyNine: '/assets/aistudio/ninety-nine-film_90e95f8a.mp4',
  whiteNoiseClip: '/assets/aistudio/white-noise-lottydarko-clip_9603c38a.mp4',
  whiteNoiseFull: null as string | null, // Slot for white-noise-film.mp4
  minimumWage: null as string | null, // Slot for minimum-wage-film.mp4
};

export const TEXTURE_PACK_SLOTS: Record<string, TextureMapSlot> = {
  Marble012: { id: 'Marble012', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Marble016: { id: 'Marble016', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Marble021: { id: 'Marble021', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Onyx015: { id: 'Onyx015', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Metal008: { id: 'Metal008', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Metal017: { id: 'Metal017', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Leather030: { id: 'Leather030', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Leather037: { id: 'Leather037', colorUrl: null, normalUrl: null, roughnessUrl: null },
  Fabric084: { id: 'Fabric084', colorUrl: null, normalUrl: null, roughnessUrl: null },
};

export const STATUE_SLOTS: StatueSlot[] = [
  {
    id: 'zeus',
    label: 'Zeus',
    floorIndex: 0,
    position: [-2.42, -1.46, -1.75],
    rotationY: 0.34,
    targetHeight: 1.95,
    plinthHeight: 0.42,
    glbUrl: null,
  },
  {
    id: 'stone-lion',
    label: 'Stone Lion',
    floorIndex: 0,
    position: [2.42, -1.46, -1.75],
    rotationY: -0.34,
    targetHeight: 1.45,
    plinthHeight: 0.42,
    glbUrl: null,
  },
  {
    id: 'greek-goddess',
    label: 'Greek Goddess',
    floorIndex: 1,
    position: [-2.82, -1.46, -2.15],
    rotationY: 0.36,
    targetHeight: 1.88,
    plinthHeight: 0.36,
    glbUrl: null,
  },
  {
    id: 'classical-statue',
    label: 'Classical Statue',
    floorIndex: 2,
    position: [2.82, -1.46, -2.15],
    rotationY: -0.36,
    targetHeight: 1.88,
    plinthHeight: 0.36,
    glbUrl: null,
  },
  {
    id: 'roman-emperor-bust',
    label: 'Roman Emperor Bust',
    floorIndex: 3,
    position: [-2.82, -1.46, -2.1],
    rotationY: 0.4,
    targetHeight: 0.78,
    plinthHeight: 1.08,
    glbUrl: null,
  },
  {
    id: 'classical-bust',
    label: 'Classical Bust',
    floorIndex: 4,
    position: [2.82, -1.46, -2.1],
    rotationY: -0.4,
    targetHeight: 0.78,
    plinthHeight: 1.08,
    glbUrl: null,
  },
  {
    id: 'bronze-bull-head',
    label: 'Bronze Bull Head',
    floorIndex: 5,
    position: [-2.82, -1.46, -2.1],
    rotationY: 0.36,
    targetHeight: 0.82,
    plinthHeight: 1.06,
    glbUrl: null,
  },
];
