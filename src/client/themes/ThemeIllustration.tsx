import React from 'react';
import { getPresetAssetPath } from '../../shared/constants/themes.constants';
import type { ThemeVariant } from '../../shared/types/event.types';

export function ThemeIllustration(props: {
  readonly variant: ThemeVariant;
  readonly customIllustrationUrl?: string | null;
}): React.ReactElement {
  const src =
    props.variant === 'custom' && props.customIllustrationUrl
      ? props.customIllustrationUrl
      : getPresetAssetPath(props.variant);

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-[var(--theme-border)] bg-slate-50 shadow-2xs">
      <img
        src={src}
        alt="Birthday party header illustration"
        data-testid="hero-illustration-img"
        className="aspect-video w-full object-cover"
      />
    </div>
  );
}
