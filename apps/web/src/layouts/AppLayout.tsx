import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, Navigate } from 'react-router-dom';
import { UserButton, useAuth } from '@clerk/clerk-react';
import { setAuthTokenGetter } from '@/lib/api';
import { getBillingStatus } from '@/lib/billing';

type Gate = 'checking' | 'ok' | 'locked';

export default function AppLayout() {
  const { getToken, isLoaded } = useAuth();
  const location = useLocation();
  const [gate, setGate] = useState<Gate>('checking');
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    setAuthTokenGetter(() => getToken());
  }, [getToken]);

  // Subscription gate. A user who once subscribed but is no longer active
  // (trial expired, payment failed, canceled) hits the paywall. Status 'none'
  // means they never subscribed — a condómino invited to a building, or a
  // representante before their first checkout — so they pass through here; the
  // building-creation guard handles the first subscribe.
  useEffect(() => {
    if (!isLoaded) return;
    let active = true;
    const justPaid =
      new URLSearchParams(location.search).get('sub') === 'success';

    const check = async (attempt = 0) => {
      try {
        const s = await getBillingStatus();
        if (!active) return;
        const locked = !s.active && s.status !== 'none';
        if (locked && justPaid && attempt < 5) {
          // Stripe just redirected back; the webhook may still be in flight.
          setTimeout(() => check(attempt + 1), 1500);
          return;
        }
        if (s.status === 'trialing' && s.active && s.trialEndsAt) {
          const days = Math.ceil(
            (new Date(s.trialEndsAt).getTime() - Date.now()) / 86400000,
          );
          setTrialDaysLeft(Math.max(0, days));
        } else {
          setTrialDaysLeft(null);
        }
        setGate(locked ? 'locked' : 'ok');
      } catch {
        // Fail open: never lock people out on a transient billing error.
        if (active) setGate('ok');
      }
    };

    check();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded]);

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { to: '/profile', label: 'Perfil', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
  ];

  if (gate === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        A carregar…
      </div>
    );
  }

  if (gate === 'locked') {
    return <Navigate to="/subscribe" replace />;
  }

  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      {/* Desktop header */}
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 md:h-16">
          <div className="flex items-center gap-6 md:gap-8">
            <Link to="/dashboard" className="flex items-center gap-2">
              <img src="/vera-mark.svg" alt="" className="h-7 w-7 md:h-8 md:w-8" />
              <span className="font-heading text-lg font-bold tracking-tight md:text-xl">
                Vera
              </span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    location.pathname === link.to
                      ? 'bg-secondary text-secondary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <UserButton />
        </div>
      </header>

      {trialDaysLeft !== null && (
        <Link
          to="/subscribe"
          className={`block border-b text-center text-sm font-medium transition-colors ${
            trialDaysLeft <= 2
              ? 'bg-clay-50 text-clay-700 hover:bg-clay-100'
              : 'bg-terracotta-50 text-terracotta-800 hover:bg-terracotta-100'
          }`}
        >
          <span className="mx-auto block max-w-5xl px-4 py-2.5">
            {trialDaysLeft === 0
              ? 'O teu trial termina hoje · '
              : `Trial: ${trialDaysLeft} ${trialDaysLeft === 1 ? 'dia' : 'dias'} restantes · `}
            <span className="underline">Escolher plano</span>
          </span>
        </Link>
      )}

      <main className="mx-auto max-w-5xl px-4 py-5 md:py-8">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/90 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-md justify-around py-2">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex flex-col items-center gap-0.5 px-4 py-1 text-[11px] font-medium ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-[21px] w-[21px]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={active ? 2.2 : 1.8}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={link.icon} />
                </svg>
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
