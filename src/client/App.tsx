import React, { useEffect, useState } from 'react';
import { apiClient } from './api/client';
import { GuestVictorFooter } from './components/GuestInfoCards';
import {
  AdminEventDetailPage,
  AdminEventListPage,
  AdminLoginPage,
  AdminNewEventPage
} from './pages/AdminPages';
import { ComponentSandboxPage } from './pages/ComponentSandboxPage';
import { GuestInvitePage } from './pages/GuestInvitePage';

function RootWelcomePage(props: {
  readonly onNavigate: (path: string) => void;
}): React.ReactElement {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
      <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Birthday Party Invitation</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please scan the QR code on your printed birthday invitation card to view the party details
          and submit your RSVP.
        </p>
        <div className="mt-6 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => props.onNavigate('/admin')}
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            Host Admin Sign In →
          </button>
        </div>
      </div>
      <GuestVictorFooter />
    </div>
  );
}

function renderAdminSubroute(
  pathname: string,
  navigate: (path: string) => void,
  onLogout: () => Promise<void>
): React.ReactElement {
  if (pathname === '/admin/events/new') {
    return <AdminNewEventPage onNavigate={navigate} />;
  }
  const qrId = pathname.match(/^\/admin\/events\/([^/]+)\/qr$/)?.[1];
  if (qrId) {
    return <AdminEventDetailPage eventId={qrId} initialTab="qr" onNavigate={navigate} />;
  }
  const detailId = pathname.match(/^\/admin\/events\/([^/]+)$/)?.[1];
  if (detailId) {
    return <AdminEventDetailPage eventId={detailId} onNavigate={navigate} />;
  }
  return <AdminEventListPage onNavigate={navigate} onLogout={onLogout} />;
}

function AdminRouteSwitch(props: {
  readonly pathname: string;
  readonly adminAuthed: boolean | null;
  readonly setAdminAuthed: (v: boolean) => void;
  readonly navigate: (path: string) => void;
}): React.ReactElement {
  if (props.adminAuthed === null) {
    return <div className="p-8 text-sm font-semibold text-slate-600">Checking session...</div>;
  }
  if (!props.adminAuthed || props.pathname === '/admin/login') {
    return (
      <AdminLoginPage
        onAuthenticated={() => {
          props.setAdminAuthed(true);
          props.navigate('/admin');
        }}
      />
    );
  }
  const handleLogout = async (): Promise<void> => {
    await apiClient.logoutAdmin();
    props.setAdminAuthed(false);
    props.navigate('/admin/login');
  };
  return renderAdminSubroute(props.pathname, props.navigate, handleLogout);
}

export function App(): React.ReactElement {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [adminAuthed, setAdminAuthed] = useState<boolean | null>(null);

  const navigate = (path: string): void => {
    window.history.pushState({}, '', path);
    setPathname(path);
  };

  useEffect(() => {
    const onPop = (): void => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (pathname.startsWith('/admin')) {
      apiClient.checkAdminSession().then((r) => setAdminAuthed(r.authenticated)).catch(() => setAdminAuthed(false));
    }
  }, [pathname]);

  const inviteToken = pathname.match(/^\/(?:invite|i)\/([^/]+)$/)?.[1];
  if (inviteToken) return <GuestInvitePage publicToken={inviteToken} />;
  if (pathname === '/sandbox') return <ComponentSandboxPage />;
  if (pathname.startsWith('/admin')) {
    return <AdminRouteSwitch pathname={pathname} adminAuthed={adminAuthed} setAdminAuthed={setAdminAuthed} navigate={navigate} />;
  }
  return <RootWelcomePage onNavigate={navigate} />;
}
