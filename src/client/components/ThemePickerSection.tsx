import React, { useRef, useState } from 'react';
import {
  extractCustomIllustrationUrl,
  mergeCustomIllustrationConfig,
  validateCustomImageDataUrl,
  validateUploadedImageFileMeta
} from '../../core/validation/image-upload.engine';
import {
  BOYS_VARIANTS,
  GIRLS_VARIANTS,
  getDefaultVariant,
  type ThemeVariantMeta
} from '../../shared/constants/themes.constants';
import type { CreateEventDto, ThemeId, ThemeVariant } from '../../shared/types/event.types';

const MAX_RESIZE_WIDTH = 1200;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function compressRasterImage(dataUrl: string, mimeType: string): Promise<string> {
  return new Promise((resolve) => {
    if (mimeType === 'image/svg+xml' || typeof Image === 'undefined') {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const scale = img.width > MAX_RESIZE_WIDTH ? MAX_RESIZE_WIDTH / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(dataUrl); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outMime = mimeType === 'image/png' ? 'image/webp' : 'image/jpeg';
      const compressed = canvas.toDataURL(outMime, 0.85);
      resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function processUploadedIllustration(file: File): Promise<
  { readonly ok: true; readonly dataUrl: string } | { readonly ok: false; readonly error: string }
> {
  const metaCheck = validateUploadedImageFileMeta({ type: file.type, size: file.size, name: file.name });
  if (!metaCheck.ok) return metaCheck;
  const rawDataUrl = await readFileAsDataUrl(file);
  const optimized = await compressRasterImage(rawDataUrl, file.type);
  const dataCheck = validateCustomImageDataUrl(optimized);
  if (!dataCheck.ok) return dataCheck;
  return { ok: true, dataUrl: optimized };
}

function ThemeModeButtons(props: {
  readonly themeId: ThemeId;
  readonly currentVariant: ThemeVariant;
  readonly onSelectTheme: (id: ThemeId, variant: ThemeVariant) => void;
}): React.ReactElement {
  const boysCls = props.themeId === 'boys' ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-800';
  const girlsCls = props.themeId === 'girls' ? 'border-pink-600 bg-pink-600 text-white' : 'border-slate-300 bg-white text-slate-800';
  const nextVariant = (target: ThemeId): ThemeVariant =>
    props.currentVariant === 'custom' ? 'custom' : getDefaultVariant(target);

  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" data-testid="theme-btn-boys" onClick={() => props.onSelectTheme('boys', nextVariant('boys'))} className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold ${boysCls}`}>Boys Style (Blue)</button>
      <button type="button" data-testid="theme-btn-girls" onClick={() => props.onSelectTheme('girls', nextVariant('girls'))} className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold ${girlsCls}`}>Girls Style (Pink)</button>
    </div>
  );
}

function CustomUploadThumbnail(props: {
  readonly customUrl: string | null;
  readonly onBrowse: () => void;
  readonly onSelectExisting: () => void;
}): React.ReactElement {
  if (props.customUrl) {
    return (
      <button type="button" onClick={props.onSelectExisting} className="w-full overflow-hidden rounded-xl border border-slate-200">
        <img src={props.customUrl} alt="Custom uploaded preview" className="aspect-video w-full object-cover" />
      </button>
    );
  }
  return (
    <button type="button" onClick={props.onBrowse} className="flex aspect-video w-full flex-col items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-200">
      <span className="text-lg">+</span>
      <span>Upload Custom</span>
    </button>
  );
}

function CustomUploadCard(props: {
  readonly isSelected: boolean;
  readonly customUrl: string | null;
  readonly error: string | null;
  readonly onFileSelected: (file: File) => Promise<void>;
  readonly onSelectExisting: () => void;
}): React.ReactElement {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const borderCls = props.isSelected ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20' : 'border-dashed border-slate-300 bg-white hover:border-slate-400';

  return (
    <div data-testid="variant-card-custom" className={`flex flex-col justify-between rounded-2xl border-2 p-2.5 transition ${borderCls}`}>
      <input
        ref={inputRef} type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
        aria-label="Upload custom party illustration" data-testid="custom-illustration-input" className="hidden"
        onChange={async (e) => { const f = e.target.files?.[0]; if (f) await props.onFileSelected(f); e.target.value = ''; }}
      />
      <CustomUploadThumbnail customUrl={props.customUrl} onBrowse={() => inputRef.current?.click()} onSelectExisting={props.onSelectExisting} />
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between gap-1">
          <p className="text-xs font-extrabold text-slate-900">Custom Image</p>
          <button type="button" onClick={() => inputRef.current?.click()} className="text-[11px] font-bold text-blue-600 hover:underline">
            {props.customUrl ? 'Replace' : 'Browse'}
          </button>
        </div>
        <p className="text-[10px] leading-tight text-slate-500">PNG, JPG, WebP, SVG · Recommended 1200×675px (16:9) · Max 5 MB</p>
        {props.error && <p role="alert" className="text-[11px] font-semibold text-rose-600">{props.error}</p>}
      </div>
    </div>
  );
}

function PresetVariantCard(props: {
  readonly meta: ThemeVariantMeta;
  readonly isSelected: boolean;
  readonly onSelect: () => void;
}): React.ReactElement {
  const cls = props.isSelected ? 'border-slate-900 bg-white ring-2 ring-slate-900/10' : 'border-slate-200 bg-white/80 hover:bg-white';
  return (
    <button type="button" data-testid={`variant-btn-${props.meta.id}`} onClick={props.onSelect} className={`flex flex-col rounded-2xl border-2 p-2 text-left transition ${cls}`}>
      <img src={props.meta.assetPath} alt={props.meta.label} className="aspect-video w-full rounded-xl object-cover" />
      <p className="mt-2 text-xs font-extrabold text-slate-900">{props.meta.label}</p>
      <p className="text-[11px] text-slate-500">{props.meta.description}</p>
    </button>
  );
}

export interface ThemePickerSectionProps {
  readonly themeId: ThemeId;
  readonly themeVariant: ThemeVariant;
  readonly themeConfigJson: string | undefined;
  readonly onBatchUpdate: (patch: Partial<CreateEventDto>) => void;
}

export function ThemePickerSection(props: ThemePickerSectionProps): React.ReactElement {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const variants = props.themeId === 'boys' ? BOYS_VARIANTS : GIRLS_VARIANTS;
  const customUrl = extractCustomIllustrationUrl(props.themeConfigJson);

  const handleFile = async (file: File): Promise<void> => {
    setUploadError(null);
    const result = await processUploadedIllustration(file);
    if (!result.ok) { setUploadError(result.error); return; }
    props.onBatchUpdate({
      themeVariant: 'custom',
      themeConfigJson: mergeCustomIllustrationConfig(props.themeConfigJson, result.dataUrl)
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Party Theme & Illustration Preset</p>
      <ThemeModeButtons themeId={props.themeId} currentVariant={props.themeVariant} onSelectTheme={(id, v) => props.onBatchUpdate({ themeId: id, themeVariant: v })} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <CustomUploadCard isSelected={props.themeVariant === 'custom'} customUrl={customUrl} error={uploadError} onFileSelected={handleFile} onSelectExisting={() => props.onBatchUpdate({ themeVariant: 'custom' })} />
        {variants.map((v) => <PresetVariantCard key={v.id} meta={v} isSelected={props.themeVariant === v.id} onSelect={() => props.onBatchUpdate({ themeId: props.themeId, themeVariant: v.id })} />)}
      </div>
    </div>
  );
}
