import type { BoysVariant, GirlsVariant, ThemeId, ThemeVariant } from '../types/event.types';

export interface ThemeVariantMeta {
  readonly id: ThemeVariant;
  readonly themeId: ThemeId;
  readonly label: string;
  readonly description: string;
}

export const BOYS_VARIANTS: readonly ThemeVariantMeta[] = [
  { id: 'dino', themeId: 'boys', label: 'Dino Adventure', description: 'Friendly dinosaurs & party hats' },
  { id: 'racing', themeId: 'boys', label: 'Grand Prix Racing', description: 'Speedy karts & chequered flags' },
  { id: 'aviation', themeId: 'boys', label: 'Sky Aviation', description: 'Biplanes, clouds & hot air balloons' },
  { id: 'hero', themeId: 'boys', label: 'Super Hero', description: 'Original comic cape & starry skyline' },
  { id: 'blocks', themeId: 'boys', label: 'Building Blocks', description: 'Colourful brick castle & balloons' }
];

export const GIRLS_VARIANTS: readonly ThemeVariantMeta[] = [
  { id: 'dolls', themeId: 'girls', label: 'Dolls & Toys', description: 'Tea party dolls, teddy & carousel' },
  { id: 'animals', themeId: 'girls', label: 'Woodland Animals', description: 'Cute bunny, fawn & forest cake' },
  { id: 'cartoon', themeId: 'girls', label: 'Dreamy Rainbow', description: 'Pastel rainbow, stars & magic wand' },
  { id: 'flowers', themeId: 'girls', label: 'Blossom Garden', description: 'Spring flowers, garlands & butterflies' }
];

export const ALL_THEME_VARIANTS: readonly ThemeVariantMeta[] = [
  ...BOYS_VARIANTS,
  ...GIRLS_VARIANTS
];

export function isValidVariantForTheme(themeId: ThemeId, variant: string): variant is ThemeVariant {
  const list = themeId === 'boys' ? BOYS_VARIANTS : GIRLS_VARIANTS;
  return list.some((item) => item.id === variant);
}

export function getDefaultVariant(themeId: ThemeId): BoysVariant | GirlsVariant {
  return themeId === 'boys' ? 'dino' : 'dolls';
}
