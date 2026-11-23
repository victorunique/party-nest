import type { BoysVariant, GirlsVariant, ThemeId, ThemeVariant } from '../types/event.types';

export interface ThemeVariantMeta {
  readonly id: BoysVariant | GirlsVariant;
  readonly themeId: ThemeId;
  readonly label: string;
  readonly description: string;
  readonly assetPath: string;
}

export const BOYS_VARIANTS: readonly ThemeVariantMeta[] = [
  { id: 'dino', themeId: 'boys', label: 'Dino Adventure', description: 'Friendly dinosaurs & party hats', assetPath: '/illustrations/boys-dino.svg' },
  { id: 'racing', themeId: 'boys', label: 'Grand Prix Racing', description: 'Speedy karts & chequered flags', assetPath: '/illustrations/boys-racing.svg' },
  { id: 'aviation', themeId: 'boys', label: 'Sky Aviation', description: 'Biplanes, clouds & hot air balloons', assetPath: '/illustrations/boys-aviation.svg' },
  { id: 'hero', themeId: 'boys', label: 'Super Hero', description: 'Original comic cape & starry skyline', assetPath: '/illustrations/boys-hero.svg' },
  { id: 'blocks', themeId: 'boys', label: 'Building Blocks', description: 'Colourful brick castle & balloons', assetPath: '/illustrations/boys-blocks.svg' }
];

export const GIRLS_VARIANTS: readonly ThemeVariantMeta[] = [
  { id: 'dolls', themeId: 'girls', label: 'Dolls & Toys', description: 'Tea party dolls, teddy & cupcakes', assetPath: '/illustrations/girls-dolls.svg' },
  { id: 'animals', themeId: 'girls', label: 'Woodland Animals', description: 'Cute bunny, kitten & forest cake', assetPath: '/illustrations/girls-animals.svg' },
  { id: 'cartoon', themeId: 'girls', label: 'Dreamy Rainbow', description: 'Pastel rainbow, clouds & magic wand', assetPath: '/illustrations/girls-cartoon.svg' },
  { id: 'flowers', themeId: 'girls', label: 'Blossom Garden', description: 'Spring flowers, wreath & butterflies', assetPath: '/illustrations/girls-flowers.svg' },
  { id: 'unicorn', themeId: 'girls', label: 'Magical Unicorn', description: 'Starry pastel unicorn & rainbow mane', assetPath: '/illustrations/girls-unicorn.svg' }
];

export const ALL_THEME_VARIANTS: readonly ThemeVariantMeta[] = [
  ...BOYS_VARIANTS,
  ...GIRLS_VARIANTS
];

export function getPresetAssetPath(variant: ThemeVariant): string {
  const found = ALL_THEME_VARIANTS.find((item) => item.id === variant);
  return found?.assetPath ?? '/illustrations/boys-dino.svg';
}

export function isValidVariantForTheme(themeId: ThemeId, variant: string): variant is ThemeVariant {
  if (variant === 'custom') return true;
  const list = themeId === 'boys' ? BOYS_VARIANTS : GIRLS_VARIANTS;
  return list.some((item) => item.id === variant);
}

export function getDefaultVariant(themeId: ThemeId): BoysVariant | GirlsVariant {
  return themeId === 'boys' ? 'dino' : 'dolls';
}
