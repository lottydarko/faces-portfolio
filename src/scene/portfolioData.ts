import { COVER_SLOTS, VIDEO_SLOTS } from './assetManifest';

export type PackageKind = 'jewel-case' | 'framed-poster';

export type StickerBrand =
  | 'Warner Bros.'
  | 'EMPIRE'
  | 'vevo'
  | 'Kids In The Spotlight';

export interface PortfolioPiece {
  id: string;
  floorIndex: number; // 1..6 (0 is THE GATE)
  title: string;
  format: string;
  year: number;
  subInfo: string;
  packageKind: PackageKind;
  sticker: StickerBrand | null; // Strictly only where work truly carries the studio/company logo
  coverUrl?: string;
  videoUrl?: string;
  altVideoUrl?: string;
  palette: {
    bgTop: string;
    bgBottom: string;
    accent: string;
    secondary: string;
  };
}

export const FLOOR_SPACING = 18.0;

export const PORTFOLIO_PIECES: PortfolioPiece[] = [
  {
    id: 'faces',
    floorIndex: 1,
    title: 'Faces',
    format: 'Single',
    year: 2026,
    subInfo: 'Single  ·  2026  ·  EMPIRE',
    packageKind: 'jewel-case',
    sticker: 'EMPIRE',
    coverUrl: COVER_SLOTS.faces,
    videoUrl: VIDEO_SLOTS.faces,
    palette: {
      bgTop: '#2c3a32',
      bgBottom: '#161b18',
      accent: '#d6a25c',
      secondary: '#8f3028',
    },
  },
  {
    id: 'stuck-in-the-wind',
    floorIndex: 2,
    title: 'Stuck in the Wind',
    format: 'Single',
    year: 2025,
    subInfo: 'Single  ·  2025  ·  VEVO',
    packageKind: 'jewel-case',
    sticker: 'vevo',
    coverUrl: '/assets/covers/stuck-in-the-wind.jpg',
    videoUrl: VIDEO_SLOTS.stuckInTheWind,
    palette: {
      bgTop: '#233240',
      bgBottom: '#121820',
      accent: '#e0b06d',
      secondary: '#6b8fa6',
    },
  },
  {
    id: 'legacy-americano',
    floorIndex: 3,
    title: 'Legacy Americano',
    format: 'Single',
    year: 2025,
    subInfo: 'Single  ·  2025  ·  Official Release',
    packageKind: 'jewel-case',
    sticker: null, // No company logo invented
    coverUrl: COVER_SLOTS.legacyAmericanoSpotify ?? '/assets/covers/legacy-americano.jpg',
    videoUrl: VIDEO_SLOTS.legacyAmericano,
    palette: {
      bgTop: '#3a2419',
      bgBottom: '#150d09',
      accent: '#e3a65d',
      secondary: '#9c4e2e',
    },
  },
  {
    id: 'ninety-nine',
    floorIndex: 4,
    title: 'NINETY-NINE',
    format: 'Album',
    year: 2024,
    subInfo: 'Album  ·  2024  ·  Studio Release',
    packageKind: 'jewel-case',
    sticker: null, // No company logo invented
    coverUrl: '/assets/covers/ninety-nine.jpg',
    videoUrl: VIDEO_SLOTS.ninetyNine,
    palette: {
      bgTop: '#361f22',
      bgBottom: '#140c0d',
      accent: '#deb173',
      secondary: '#8c3b3d',
    },
  },
  {
    id: 'white-noise',
    floorIndex: 5,
    title: 'White Noise',
    format: 'Film',
    year: 2025,
    subInfo: 'Film  ·  2025  ·  Kids In The Spotlight',
    packageKind: 'framed-poster',
    sticker: 'Kids In The Spotlight',
    coverUrl: '/assets/covers/white-noise.jpg',
    videoUrl: VIDEO_SLOTS.whiteNoiseClip,
    altVideoUrl: VIDEO_SLOTS.whiteNoiseFull ?? undefined,
    palette: {
      bgTop: '#2e2b27',
      bgBottom: '#141311',
      accent: '#e8dfd1',
      secondary: '#8f8474',
    },
  },
  {
    id: 'minimum-wage',
    floorIndex: 6,
    title: 'Minimum Wage',
    format: 'Film',
    year: 2024,
    subInfo: 'Film  ·  2024  ·  Warner Bros.',
    packageKind: 'framed-poster',
    sticker: 'Warner Bros.',
    videoUrl: VIDEO_SLOTS.minimumWage ?? undefined,
    palette: {
      bgTop: '#262922',
      bgBottom: '#111310',
      accent: '#cf9e5c',
      secondary: '#5b6b4c',
    },
  },
];
