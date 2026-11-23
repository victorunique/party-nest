import QRCode from 'qrcode';
import React, { useEffect, useState } from 'react';
import type { EnrichedAdminEvent } from '../api/client';

function RotateTokenDangerBox(props: {
  readonly confirming: boolean;
  readonly setConfirming: (v: boolean) => void;
  readonly onRotateToken: () => Promise<void>;
}): React.ReactElement {
  if (!props.confirming) {
    return (
      <button type="button" data-testid="start-rotate-token-btn" onClick={() => props.setConfirming(true)} className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700">
        Regenerate Invitation Link
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-2xl border border-rose-300 bg-rose-50 p-3.5">
      <p className="text-xs font-bold text-rose-900">Warning: Any already-printed paper QR codes will stop working immediately!</p>
      <div className="flex gap-2">
        <button type="button" data-testid="confirm-rotate-token-btn" onClick={async () => { await props.onRotateToken(); props.setConfirming(false); }} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white">
          Yes, Regenerate & Invalidate Old QR
        </button>
        <button type="button" onClick={() => props.setConfirming(false)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700">Cancel</button>
      </div>
    </div>
  );
}

function triggerSvgDownload(svgMarkup: string, childName: string): void {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${childName.toLowerCase()}-party-qr.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

function QrActionButtons(props: {
  readonly inviteUrl: string;
  readonly childName: string;
  readonly svgMarkup: string;
  readonly png2048Url: string;
}): React.ReactElement {
  const [copied, setCopied] = useState(false);
  const handleCopy = (): void => {
    navigator.clipboard?.writeText(props.inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={handleCopy} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">
        {copied ? 'Copied!' : 'Copy Invitation Link'}
      </button>
      <button type="button" onClick={() => triggerSvgDownload(props.svgMarkup, props.childName)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white">
        Download Vector SVG (For Canva / Print)
      </button>
      {props.png2048Url && (
        <a href={props.png2048Url} download={`${props.childName.toLowerCase()}-party-qr-2048.png`} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800">
          Download PNG (2048×2048)
        </a>
      )}
    </div>
  );
}

function useGeneratedQrAssets(inviteUrl: string): { readonly svgMarkup: string; readonly png1024Url: string; readonly png2048Url: string } {
  const [svgMarkup, setSvgMarkup] = useState('');
  const [png1024Url, setPng1024Url] = useState('');
  const [png2048Url, setPng2048Url] = useState('');

  useEffect(() => {
    const opts = { errorCorrectionLevel: 'H' as const, margin: 4, color: { dark: '#0F172A', light: '#FFFFFF' } };
    QRCode.toString(inviteUrl, { ...opts, type: 'svg' }).then(setSvgMarkup);
    QRCode.toDataURL(inviteUrl, { ...opts, width: 1024 }).then(setPng1024Url);
    QRCode.toDataURL(inviteUrl, { ...opts, width: 2048 }).then(setPng2048Url);
  }, [inviteUrl]);

  return { svgMarkup, png1024Url, png2048Url };
}

export function AdminQrCenter(props: {
  readonly event: EnrichedAdminEvent;
  readonly onRotateToken: () => Promise<void>;
}): React.ReactElement {
  const [confirmingRotate, setConfirmingRotate] = useState(false);
  const inviteUrl = `${window.location.origin}/invite/${props.event.publicToken}`;
  const assets = useGeneratedQrAssets(inviteUrl);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-6">
          {assets.png1024Url && <img src={assets.png1024Url} alt="Party Invitation QR Code" data-testid="qr-preview-img" className="h-56 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-sm" />}
          <p className="mt-3 text-xs font-semibold text-slate-600">Print-Ready QR (High Contrast + 4-Module Quiet Zone)</p>
        </div>
        <div className="space-y-4">
          <h3 className="text-lg font-extrabold text-slate-900">Invitation Link & Print QR Downloads</h3>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-bold uppercase text-slate-500">Public Invitation URL</p>
            <p data-testid="public-invite-url" className="mt-1 break-all font-mono text-xs text-slate-800">{inviteUrl}</p>
          </div>
          <QrActionButtons inviteUrl={inviteUrl} childName={props.event.childName} svgMarkup={assets.svgMarkup} png2048Url={assets.png2048Url} />
          <div className="border-t border-slate-100 pt-4">
            <RotateTokenDangerBox confirming={confirmingRotate} setConfirming={setConfirmingRotate} onRotateToken={props.onRotateToken} />
          </div>
        </div>
      </div>
    </div>
  );
}
