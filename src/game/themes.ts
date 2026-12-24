export type ColorSchemeId =
  | 'classic'
  | 'classic-dark'
  | 'sunset'
  | 'sage'
  | 'slate'
  | 'amoled';

export interface ColorSchemeMeta {
  id: ColorSchemeId;
  name: string;
  subtitle: string;
  isLight: boolean;
  bgHex: string;
  boardHex: string;
  previewTiles: [string, string, string, string];
}

export const COLOR_SCHEMES: ColorSchemeMeta[] = [
  {
    id: 'classic',
    name: 'Классика',
    subtitle: 'Тёплая светлая',
    isLight: true,
    bgHex: '#FAF8EF',
    boardHex: '#BBADA0',
    previewTiles: ['#EEE4DA', '#F2A65A', '#DF6B41', '#D9A726'],
  },
  {
    id: 'classic-dark',
    name: 'Классика',
    subtitle: 'Тёплая тёмная',
    isLight: false,
    bgHex: '#1B1917',
    boardHex: '#2E2925',
    previewTiles: ['#423C36', '#C97B36', '#C45335', '#D6A124'],
  },
  {
    id: 'sunset',
    name: 'Закат',
    subtitle: 'Персик и ягода',
    isLight: true,
    bgHex: '#FBF6F4',
    boardHex: '#C7B5B2',
    previewTiles: ['#F3E5E2', '#EB9F8C', '#CF5E62', '#D89624'],
  },
  {
    id: 'sage',
    name: 'Шалфей',
    subtitle: 'Спокойная зелёная',
    isLight: true,
    bgHex: '#F5F6F1',
    boardHex: '#B3BCAC',
    previewTiles: ['#E5E9DF', '#8FB08A', '#4E826D', '#C59A32'],
  },
  {
    id: 'slate',
    name: 'Грифель',
    subtitle: 'Синяя и медь',
    isLight: true,
    bgHex: '#F3F5F8',
    boardHex: '#A7B1BC',
    previewTiles: ['#E4E9EF', '#7EA3BE', '#3E6B8D', '#D18332'],
  },
  {
    id: 'amoled',
    name: 'AMOLED',
    subtitle: 'Чёрная для OLED',
    isLight: false,
    bgHex: '#000000',
    boardHex: '#171717',
    previewTiles: ['#2B2724', '#A86228', '#A94128', '#C9931A'],
  },
];

export const DEFAULT_SCHEME: ColorSchemeId = 'classic';

export function normalizeColorScheme(value: unknown, legacyDarkMode?: boolean): ColorSchemeId {
  if (value === 'dusk') return 'classic-dark';
  if (value === 'coral-mint') return 'sunset';
  if (value === 'moss' || value === 'forest') return 'sage';
  if (value === 'arctic' || value === 'ocean') return 'slate';
  if (COLOR_SCHEMES.some((s) => s.id === value)) {
    return value as ColorSchemeId;
  }
  return legacyDarkMode ? 'classic-dark' : DEFAULT_SCHEME;
}

export function getSchemeMeta(id: ColorSchemeId): ColorSchemeMeta {
  return COLOR_SCHEMES.find((s) => s.id === id) ?? COLOR_SCHEMES[0];
}
