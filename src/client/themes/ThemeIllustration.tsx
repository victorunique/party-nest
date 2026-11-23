import React from 'react';
import type { ThemeVariant } from '../../shared/types/event.types';

function DinoSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <circle cx="120" cy="60" r="52" fill="#E0F2FE" />
      <circle cx="45" cy="30" r="10" fill="#FDB022" />
      <path d="M85 88 C85 52, 130 42, 148 58 C162 58, 175 68, 172 88 Z" fill="#10B981" />
      <polygon points="112,48 122,22 132,50" fill="#F59E0B" />
      <circle cx="136" cy="58" r="4" fill="#0F172A" />
      <path d="M65 88 Q75 72 92 80" stroke="#10B981" strokeWidth="8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function RacingSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <rect x="30" y="25" width="180" height="75" rx="35" fill="#DBEAFE" />
      <path d="M65 78 L175 78 L160 54 L90 54 Z" fill="#175CD3" />
      <polygon points="110,54 135,54 128,40 115,40" fill="#FDB022" />
      <circle cx="85" cy="80" r="14" fill="#0F172A" />
      <circle cx="85" cy="80" r="6" fill="#F8FAFC" />
      <circle cx="155" cy="80" r="14" fill="#0F172A" />
      <circle cx="155" cy="80" r="6" fill="#F8FAFC" />
    </svg>
  );
}

function AviationSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <circle cx="60" cy="70" r="22" fill="#FFFFFF" />
      <circle cx="180" cy="45" r="18" fill="#FFFFFF" />
      <path d="M70 60 L165 48 L155 72 L75 72 Z" fill="#175CD3" />
      <rect x="105" y="36" width="46" height="8" rx="4" fill="#FDB022" />
      <circle cx="168" cy="60" r="7" fill="#EF4444" />
    </svg>
  );
}

function HeroSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <circle cx="120" cy="60" r="50" fill="#1E3A8A" />
      <polygon points="120,20 132,46 160,48 138,66 145,94 120,78 95,94 102,66 80,48 108,46" fill="#FDB022" />
      <circle cx="120" cy="60" r="18" fill="#175CD3" />
    </svg>
  );
}

function BlocksSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <rect x="55" y="58" width="42" height="34" rx="4" fill="#EF4444" />
      <rect x="99" y="58" width="42" height="34" rx="4" fill="#FDB022" />
      <rect x="143" y="58" width="42" height="34" rx="4" fill="#10B981" />
      <rect x="78" y="30" width="84" height="28" rx="4" fill="#175CD3" />
      <circle cx="95" cy="25" r="5" fill="#175CD3" />
      <circle cx="120" cy="25" r="5" fill="#175CD3" />
      <circle cx="145" cy="25" r="5" fill="#175CD3" />
    </svg>
  );
}

function DollsSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <circle cx="120" cy="60" r="50" fill="#FCE7F3" />
      <circle cx="95" cy="40" r="10" fill="#D97706" />
      <circle cx="145" cy="40" r="10" fill="#D97706" />
      <circle cx="120" cy="56" r="24" fill="#F59E0B" />
      <circle cx="112" cy="52" r="3" fill="#1E1B4B" />
      <circle cx="128" cy="52" r="3" fill="#1E1B4B" />
      <polygon points="108,34 120,12 132,34" fill="#E86BA4" />
    </svg>
  );
}

function AnimalsSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <circle cx="120" cy="62" r="48" fill="#FAF5FF" />
      <ellipse cx="106" cy="30" rx="7" ry="20" fill="#FBCFE8" />
      <ellipse cx="134" cy="30" rx="7" ry="20" fill="#FBCFE8" />
      <circle cx="120" cy="65" r="24" fill="#FFFFFF" stroke="#E86BA4" strokeWidth="3" />
      <circle cx="112" cy="62" r="3" fill="#1E1B4B" />
      <circle cx="128" cy="62" r="3" fill="#1E1B4B" />
      <circle cx="120" cy="68" r="3" fill="#E86BA4" />
    </svg>
  );
}

function CartoonSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <path d="M55 88 A65 65 0 0 1 185 88" stroke="#E86BA4" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M70 88 A50 50 0 0 1 170 88" stroke="#FBBF24" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M85 88 A35 35 0 0 1 155 88" stroke="#A855F7" strokeWidth="10" fill="none" strokeLinecap="round" />
      <circle cx="62" cy="88" r="14" fill="#FFFFFF" />
      <circle cx="178" cy="88" r="14" fill="#FFFFFF" />
    </svg>
  );
}

function FlowersSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 240 120" className="w-48 h-28 mx-auto" aria-hidden="true">
      <circle cx="120" cy="34" r="16" fill="#F472B6" />
      <circle cx="120" cy="86" r="16" fill="#F472B6" />
      <circle cx="94" cy="60" r="16" fill="#F472B6" />
      <circle cx="146" cy="60" r="16" fill="#F472B6" />
      <circle cx="120" cy="60" r="14" fill="#FACC15" />
    </svg>
  );
}

const VARIANT_MAP: Record<ThemeVariant, () => React.ReactElement> = {
  dino: DinoSvg,
  racing: RacingSvg,
  aviation: AviationSvg,
  hero: HeroSvg,
  blocks: BlocksSvg,
  dolls: DollsSvg,
  animals: AnimalsSvg,
  cartoon: CartoonSvg,
  flowers: FlowersSvg
};

export function ThemeIllustration({
  variant
}: {
  readonly variant: ThemeVariant;
}): React.ReactElement {
  const Component = VARIANT_MAP[variant] ?? DinoSvg;
  return <Component />;
}
