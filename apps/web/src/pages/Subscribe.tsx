import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { toast } from 'sonner';
import { startCheckout, getBillingStatus } from '@/lib/billing';

const PLANS = [
  { id: 'monthly', name: 'Mensal', price: '4,90 €', period: '/mês', note: '7 dias grátis · cancela quando quiseres' },
  {
    id: 'yearly',
    name: 'Anual',
    price: '49,90 €',
    period: '/ano',
    note: '7 dias grátis · 2 meses grátis vs mensal',
    highlight: true,
  },
  { id: 'lifetime', name: 'Vitalício', price: '499 €', period: 'uma vez', note: 'Pagas uma vez. É teu para sempre.' },
];

export default function Subscribe() {
  const navigate = useNavigate();
  const { signOut } = useClerk();
  const [loading, setLoading] = useState(false);
  const [lapsed, setLapsed] = useState(false);
  const [selected, setSelected] = useState<string>('yearly');

  // Distinguish a returning subscriber whose access ended from a brand-new user.
  useEffect(() => {
    getBillingStatus()
      .then((s) => setLapsed(!s.active && s.status !== 'none'))
      .catch(() => {});
  }, []);

  const go = async (plan: string) => {
    setLoading(true);
    try {
      await startCheckout(plan);
    } catch {
      setLoading(false);
      toast.error('Não foi possível abrir o pagamento. Tenta novamente.');
    }
  };

  // Resume a plan chosen on the landing page.
  useEffect(() => {
    const pending = localStorage.getItem('vera_pending_plan');
    if (pending) {
      localStorage.removeItem('vera_pending_plan');
      go(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <button
        type="button"
        onClick={() => signOut(() => navigate('/'))}
        className="absolute right-4 top-4 text-sm text-muted-foreground hover:text-foreground"
      >
        Sair
      </button>
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <img src="/vera-mark.svg" alt="" className="mx-auto h-12 w-12" />
          <h1 className="mt-4 text-2xl font-bold">
            {lapsed ? 'O teu acesso terminou' : 'Escolhe o teu plano'}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {lapsed
              ? 'Escolhe um plano para continuar a usar a Vera.'
              : '7 dias grátis. Precisas de um plano para criar o teu prédio.'}
          </p>
        </div>
        <div className="space-y-3">
          {PLANS.map((p) => {
            const isSelected = selected === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={isSelected}
                disabled={loading}
                onClick={() => setSelected(p.id)}
                className={`relative flex w-full items-center justify-between gap-4 rounded-xl border-2 p-4 text-left transition-colors disabled:opacity-60 ${
                  isSelected
                    ? 'border-primary bg-terracotta-50 ring-2 ring-primary ring-offset-2'
                    : 'border-stone-200 bg-stone-50 hover:border-primary'
                }`}
              >
                <div>
                  <p className="flex items-center gap-2 font-semibold">
                    {p.name}
                    {p.highlight && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        Recomendado
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{p.note}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <span className="text-lg font-extrabold">{p.price}</span>
                    <span className="block text-xs text-muted-foreground">{p.period}</span>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      isSelected ? 'border-primary bg-primary text-white' : 'border-stone-300'
                    }`}
                  >
                    {isSelected && (
                      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M3 8.5l3.5 3.5L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => go(selected)}
          className="flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3.5 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {loading ? 'A abrir o pagamento seguro…' : 'Continuar para pagamento'}
        </button>
      </div>
    </div>
  );
}
