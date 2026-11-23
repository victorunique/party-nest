import React, { useEffect, useRef } from 'react';

interface TurnstileApi {
  readonly render: (
    container: HTMLElement,
    options: {
      readonly sitekey: string;
      readonly callback: (token: string) => void;
      readonly 'expired-callback': () => void;
      readonly 'error-callback': () => void;
    }
  ) => string;
  readonly remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function ensureTurnstileScript(onReady: () => void): void {
  if (window.turnstile) {
    onReady();
    return;
  }
  let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
  if (!script) {
    script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }
  script.addEventListener('load', onReady, { once: true });
}

function mountTurnstileWidget(
  container: HTMLElement,
  siteKey: string,
  onToken: (token: string | null) => void
): string | null {
  if (!window.turnstile) return null;
  return window.turnstile.render(container, {
    sitekey: siteKey,
    callback: (token) => onToken(token),
    'expired-callback': () => onToken(null),
    'error-callback': () => onToken(null)
  });
}

export function TurnstileWidget(props: {
  readonly siteKey: string | null;
  readonly onToken: (token: string | null) => void;
}): React.ReactElement | null {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const callbackRef = useRef(props.onToken);
  callbackRef.current = props.onToken;

  useEffect(() => {
    if (!props.siteKey) return;
    let active = true;
    const siteKey = props.siteKey;
    ensureTurnstileScript(() => {
      if (active && containerRef.current && !widgetIdRef.current) {
        widgetIdRef.current = mountTurnstileWidget(containerRef.current, siteKey, (t) => callbackRef.current(t));
      }
    });
    return () => {
      active = false;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [props.siteKey]);

  if (!props.siteKey) return null;
  return <div ref={containerRef} data-testid="turnstile-widget" className="flex justify-center py-1" />;
}
