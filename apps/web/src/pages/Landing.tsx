import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import {
  Bell,
  Repeat2,
  Play,
  MessageSquareText,
  FilePen,
  Radar,
  Wrench,
  Home,
  ClipboardList,
  Check,
  ArrowRight,
  CornerDownRight,
  Sparkles,
  MailCheck,
} from 'lucide-react';

function Nav() {
  const links = ['Como funciona', 'Para condóminos', 'Para representantes', 'Preços'];
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/82 backdrop-blur-[12px]">
      <div className="mx-auto flex max-w-[1140px] items-center gap-4 px-4 py-[15px] md:gap-8 md:px-8">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <img src="/vera-mark-soft.svg" width={34} height={34} alt="" />
          <span className="font-heading text-[22px] font-extrabold leading-none tracking-[-0.03em]">
            Vera<span className="text-primary">.</span>
          </span>
        </Link>
        <nav className="ml-3 hidden gap-7 md:flex">
          {links.map((l) => (
            <a
              key={l}
              href={`#${l.toLowerCase().replace(/ /g, '-')}`}
              className="text-[15px] font-medium text-muted-foreground no-underline transition-colors hover:text-foreground"
            >
              {l}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-[18px]">
          <Link
            to="/sign-in"
            className="text-[15px] font-semibold text-muted-foreground no-underline hover:text-foreground"
          >
            Entrar
          </Link>
          <Link
            to="/sign-up"
            className="inline-flex items-center rounded-[14px] bg-primary px-[15px] py-[9px] text-[14px] font-semibold text-white shadow-sm transition-colors hover:bg-terracotta-600"
          >
            Começar grátis
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-[1140px] items-center gap-10 px-4 pb-[56px] pt-12 md:gap-14 md:px-8 md:pb-[72px] md:pt-20 md:grid-cols-[1.05fr_0.95fr]">
      <div>
        <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-terracotta-700">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Gestão de avarias com IA
        </span>
        <h1 className="mt-5 text-[clamp(2.6rem,4.6vw,4rem)] font-extrabold leading-[1.04] tracking-[-0.035em]">
          As avarias do prédio,
          <br />
          tratadas até ao fim.
        </h1>
        <p className="mt-[22px] max-w-[30ch] text-[1.22rem] leading-[1.55] text-muted-foreground">
          Reportas o problema em segundos. A Vera redige o email formal para a
          empresa de gestão, confirma que foi lido e insiste sozinha até haver
          resposta.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/sign-up"
            className="inline-flex items-center rounded-[18px] bg-primary px-6 py-[15px] text-[16px] font-semibold text-white shadow-sm transition-colors hover:bg-terracotta-600"
          >
            Reportar a primeira avaria
          </Link>
          <a
            href="#como-funciona"
            className="inline-flex items-center gap-2 rounded-[18px] border border-stone-300 bg-transparent px-6 py-[15px] text-[16px] font-semibold transition-colors hover:bg-white"
          >
            <Play size={17} /> Ver como funciona
          </a>
        </div>
        <ul className="mt-[34px] flex list-none flex-wrap gap-x-[22px] gap-y-2.5 p-0">
          <li className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <MailCheck size={16} className="text-sage-500" /> Emails formais
            automáticos
          </li>
          <li className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <Bell size={16} className="text-sage-500" /> Avisos por email e
            WhatsApp
          </li>
          <li className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <Repeat2 size={16} className="text-sage-500" /> Follow-up até
            resolver
          </li>
        </ul>
      </div>
      <div className="flex justify-center">
        <HeroCard />
      </div>
    </section>
  );
}

function HeroCard() {
  return (
    <div className="w-full max-w-[420px] rounded-[24px] border bg-white p-[22px] shadow-xl">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-terracotta-100 text-terracotta-700">
          <Wrench size={17} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <strong className="text-[15.5px] font-bold leading-[1.2]">
            Elevador parado no Bloco B
          </strong>
          <span className="text-[13px] font-medium text-stone-500">
            Bloco B · 5.º andar · reportado há 3 dias
          </span>
        </div>
        <span className="rounded-full bg-clay-50 px-2.5 py-[5px] text-[11.5px] font-bold text-clay-500">
          Urgente
        </span>
      </div>
      <ol className="mt-5 flex list-none flex-col gap-[15px] border-t border-border pt-4 pl-0">
        {[
          { s: 'done', t: 'Email enviado à gestão', d: 'seg, 09:14' },
          { s: 'done', t: 'Entregue e lido', d: 'seg, 11:02' },
          { s: 'active', t: 'Sem resposta — Vera insistiu', d: 'qua, 09:00' },
          { s: 'todo', t: 'Resolução confirmada', d: '' },
        ].map((item) => (
          <li
            key={item.t}
            className={`relative flex items-center gap-[11px] pl-[26px] text-[14px] font-medium ${item.s === 'todo' ? 'text-stone-400' : 'text-foreground'}`}
          >
            <span
              className={`absolute left-0 h-4 w-4 rounded-full border-2 ${
                item.s === 'done'
                  ? 'border-primary bg-primary'
                  : item.s === 'active'
                    ? 'border-primary bg-white shadow-[0_0_0_4px_oklch(0.752_0.118_46/0.18)]'
                    : 'border-stone-300 bg-white'
              }`}
            />
            {item.t}
            {item.d && (
              <em className="ml-auto whitespace-nowrap font-mono text-[12.5px] font-medium not-italic text-stone-500">
                {item.d}
              </em>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-4 flex items-start gap-2.5 rounded-[14px] bg-terracotta-50 p-3">
        <Sparkles size={15} className="mt-0.5 shrink-0 text-primary" />
        <p className="m-0 font-serif text-[14px] font-medium italic leading-[1.45] text-terracotta-800">
          "Sem resposta há 3 dias — vou insistir hoje."
        </p>
      </div>
    </div>
  );
}

function Strip() {
  return (
    <div className="mx-auto flex max-w-[1140px] flex-wrap items-center justify-center gap-x-[14px] gap-y-2 px-4 py-1 md:px-8 text-[15px] text-stone-500">
      <span>A acompanhar avarias em</span>
      <strong className="font-heading text-[16px] font-bold text-foreground">
        1.240+
      </strong>
      <span>frações</span>
      <i className="h-1 w-1 rounded-full bg-stone-300" />
      <strong className="font-heading text-[16px] font-bold text-foreground">
        96%
      </strong>
      <span>com resposta da gestão</span>
      <i className="h-1 w-1 rounded-full bg-stone-300" />
      <strong className="font-heading text-[16px] font-bold text-foreground">
        2,3 dias
      </strong>
      <span>tempo médio até resposta</span>
    </div>
  );
}

function How() {
  const steps = [
    { icon: MessageSquareText, t: 'Reportas por palavras tuas', d: 'Descreve a avaria como falarias com um vizinho. Foto opcional. A Vera trata da formalidade.' },
    { icon: FilePen, t: 'A Vera redige o email formal', d: 'Um email institucional, com datas e localização precisas, dirigido à empresa de gestão.' },
    { icon: Radar, t: 'Monitoriza entrega e abertura', d: 'Sabes quando foi entregue e lido. Nada se perde numa caixa de entrada.' },
    { icon: Repeat2, t: 'Insiste até haver resposta', d: 'Sem resposta? A Vera faz follow-up sozinha e mantém-te a par por email e WhatsApp.' },
  ];
  return (
    <section className="mx-auto max-w-[1140px] px-4 py-16 md:px-8 md:py-[104px]" id="como-funciona">
      <div className="mb-[52px] flex flex-col items-center gap-4 text-center">
        <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-terracotta-700">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Como funciona
        </span>
        <h2 className="m-0 text-[clamp(1.9rem,3vw,2.6rem)] font-bold leading-[1.12] tracking-[-0.03em]">
          Do desabafo no grupo do prédio
          <br />
          a um processo que se resolve.
        </h2>
      </div>
      <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <article
            key={s.t}
            className="relative rounded-[18px] border bg-white p-[22px_22px_26px] shadow-[0_1px_2px_oklch(0.36_0.03_60/0.06)] transition-all hover:-translate-y-[3px] hover:shadow-[0_4px_12px_oklch(0.36_0.03_60/0.08)]"
          >
            <span className="absolute right-[22px] top-[22px] font-mono text-[13px] font-bold text-stone-300">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="mb-[18px] inline-flex h-[50px] w-[50px] items-center justify-center rounded-[14px] bg-terracotta-100 text-terracotta-700">
              <s.icon size={22} />
            </span>
            <h3 className="m-0 mb-2 text-[17px] font-bold leading-[1.25]">
              {s.t}
            </h3>
            <p className="m-0 text-[15px] leading-[1.55] text-muted-foreground">
              {s.d}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Audiences() {
  return (
    <section
      className="bg-gradient-to-b from-terracotta-50 to-stone-50 py-[104px]"
      id="para-condóminos"
    >
      <div className="mx-auto grid max-w-[1140px] gap-6 px-4 md:px-8 md:grid-cols-2">
        <article className="rounded-[24px] border bg-white p-10 shadow-sm">
          <span className="inline-flex items-center gap-[7px] rounded-full bg-terracotta-100 px-[13px] py-[7px] text-[13px] font-semibold text-terracotta-700">
            <Home size={15} /> Condóminos
          </span>
          <h3 className="mt-5 mb-[22px] text-[1.6rem] font-bold leading-[1.18] tracking-[-0.02em]">
            Reporta e esquece.
            <br />A Vera acompanha por ti.
          </h3>
          <ul className="mb-[26px] flex list-none flex-col gap-[13px] p-0">
            <li className="flex items-center gap-[11px] text-muted-foreground">
              <Check size={17} className="shrink-0 text-sage-500" /> Reportar
              uma avaria em segundos
            </li>
            <li className="flex items-center gap-[11px] text-muted-foreground">
              <Check size={17} className="shrink-0 text-sage-500" /> Ver o
              estado de cada caso, sempre claro
            </li>
            <li className="flex items-center gap-[11px] text-muted-foreground">
              <Check size={17} className="shrink-0 text-sage-500" /> Avisos
              quando há novidades
            </li>
          </ul>
          <Link
            to="/sign-up"
            className="inline-flex items-center gap-[7px] text-[15px] font-semibold text-primary no-underline transition-all hover:gap-[11px]"
          >
            Criar conta de condómino <ArrowRight size={16} />
          </Link>
        </article>
        <article className="rounded-[24px] border border-stone-900 bg-stone-900 p-10 shadow-sm">
          <span className="inline-flex items-center gap-[7px] rounded-full bg-white/10 px-[13px] py-[7px] text-[13px] font-semibold text-terracotta-200">
            <ClipboardList size={15} /> Representantes
          </span>
          <h3 className="mt-5 mb-[22px] text-[1.6rem] font-bold leading-[1.18] tracking-[-0.02em] text-white">
            Uma vista geral
            <br />
            de tudo o que está em aberto.
          </h3>
          <ul className="mb-[26px] flex list-none flex-col gap-[13px] p-0">
            <li className="flex items-center gap-[11px] text-stone-300">
              <Check size={17} className="shrink-0 text-terracotta-300" />{' '}
              Todas as avarias do edifício num só sítio
            </li>
            <li className="flex items-center gap-[11px] text-stone-300">
              <Check size={17} className="shrink-0 text-terracotta-300" /> Vê
              os emails que a Vera enviou à gestão
            </li>
            <li className="flex items-center gap-[11px] text-stone-300">
              <Check size={17} className="shrink-0 text-terracotta-300" />{' '}
              Histórico e prova de cada follow-up
            </li>
          </ul>
          <Link
            to="/sign-up"
            className="inline-flex items-center gap-[7px] text-[15px] font-semibold text-terracotta-300 no-underline transition-all hover:gap-[11px]"
          >
            Falar com a equipa <ArrowRight size={16} />
          </Link>
        </article>
      </div>
    </section>
  );
}

function EmailShowcase() {
  return (
    <section className="mx-auto max-w-[1140px] px-4 py-16 md:px-8 md:py-[104px]" id="para-representantes">
      <div className="grid items-center gap-14 md:grid-cols-[0.85fr_1.15fr]">
        <div>
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-terracotta-700">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />A voz
            formal
          </span>
          <h2 className="mt-4 text-[clamp(1.9rem,3vw,2.6rem)] font-bold leading-[1.12] tracking-[-0.03em]">
            Tu falas à vontade.
            <br />A Vera escreve a sério.
          </h2>
          <p className="mt-[22px] max-w-[38ch] text-[1.08rem] leading-[1.55] text-muted-foreground">
            A empresa de gestão recebe um email institucional, claro e datado —
            do tipo a que é obrigada a responder. Tu nunca tens de o escrever.
          </p>
          <div className="mt-[26px] flex items-center gap-2.5 rounded-[14px] border bg-white px-4 py-[13px] text-[15px] text-muted-foreground shadow-[0_1px_2px_oklch(0.36_0.03_60/0.06)]">
            <CornerDownRight size={16} className="shrink-0 text-stone-400" />
            <span>
              O teu reporte:{' '}
              <em className="text-foreground">
                "o botão do elevador do 5.º não funciona"
              </em>
            </span>
          </div>
        </div>
        <figure className="m-0 overflow-hidden rounded-[18px] border bg-white shadow-lg">
          <div className="flex flex-col gap-[7px] border-b bg-stone-50 px-6 py-[18px]">
            <span className="text-[15px]">
              <b className="inline-block w-16 text-[12px] font-semibold uppercase tracking-[0.04em] text-stone-500">
                Para
              </b>{' '}
              Gestão Atlântico, Lda.
            </span>
            <span className="text-[15px]">
              <b className="inline-block w-16 text-[12px] font-semibold uppercase tracking-[0.04em] text-stone-500">
                Assunto
              </b>{' '}
              Avaria — botão do elevador, 5.º andar, Bloco B
            </span>
          </div>
          <div className="space-y-[15px] px-7 py-[26px] font-serif text-[16px] leading-[1.66] text-stone-800">
            <p className="font-medium">Exmos. Senhores,</p>
            <p>
              Na qualidade de representante do condomínio do edifício sito na
              Rua das Oliveiras, n.º 14, venho por este meio reportar uma
              avaria no botão de chamada do elevador, no 5.º andar do Bloco B,
              detetada a 25 de maio de 2026.
            </p>
            <p>
              Solicito a verificação e reparação com a maior brevidade
              possível, dada a utilização diária do equipamento pelos
              residentes.
            </p>
            <p>
              Com os melhores cumprimentos,
              <br />A Representação do Condomínio
            </p>
          </div>
        </figure>
      </div>
    </section>
  );
}

function Pricing() {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();
  const handlePlan = (plan: string) => {
    localStorage.setItem('vera_pending_plan', plan);
    navigate(isSignedIn ? '/dashboard' : '/sign-up');
  };
  const plans = [
    {
      id: 'monthly',
      name: 'Mensal',
      price: '4,90 €',
      period: '/mês',
      note: '7 dias grátis. Cancela quando quiseres.',
      cta: 'Começar 7 dias grátis',
      highlight: false,
    },
    {
      id: 'yearly',
      name: 'Anual',
      price: '49,90 €',
      period: '/ano',
      note: '7 dias grátis · 2 meses grátis vs mensal.',
      cta: 'Começar 7 dias grátis',
      highlight: true,
      badge: 'Recomendado',
    },
    {
      id: 'lifetime',
      name: 'Vitalício',
      price: '499 €',
      period: 'uma vez',
      note: 'Pagas uma vez. É teu para sempre.',
      cta: 'Comprar acesso vitalício',
      highlight: false,
    },
  ];
  const features = [
    'Edifícios e ocorrências ilimitados',
    'Email formal redigido com IA',
    'Confirmação de entrega e leitura',
    'Follow-up automático até haver resposta',
    'Reportar e ser avisado por WhatsApp',
    'Dossier de assembleia em PDF',
    'Histórico e prova de cada contacto',
    'Vários representantes',
  ];
  return (
    <section className="mx-auto max-w-[1140px] px-4 py-16 md:px-8 md:py-[104px]" id="preços">
      <div className="mb-[52px] flex flex-col items-center gap-4 text-center">
        <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-terracotta-700">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Preços
        </span>
        <h2 className="m-0 text-[clamp(1.9rem,3vw,2.6rem)] font-bold leading-[1.12] tracking-[-0.03em]">
          Simples, justo, sem surpresas.
        </h2>
        <p className="max-w-[48ch] text-[1.08rem] leading-[1.55] text-muted-foreground">
          7 dias grátis em qualquer plano. Um preço plano para todo o condomínio — sem cobrar por fração.
        </p>
      </div>
      <div className="mx-auto grid max-w-[980px] gap-6 md:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.id}
            className={`relative rounded-[24px] bg-white p-8 ${
              p.highlight
                ? 'border-2 border-primary shadow-md'
                : 'border shadow-sm'
            }`}
          >
            {p.badge && (
              <span className="absolute -top-3 right-6 rounded-full bg-primary px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-white">
                {p.badge}
              </span>
            )}
            <span
              className={`text-[13px] font-semibold uppercase tracking-[0.08em] ${
                p.highlight ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {p.name}
            </span>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-[2.6rem] font-extrabold leading-none tracking-tight">
                {p.price}
              </span>
              <span className="text-muted-foreground">{p.period}</span>
            </div>
            <p className="mt-2 text-[14px] font-medium text-primary">{p.note}</p>
            <button
              type="button"
              onClick={() => handlePlan(p.id)}
              className={`mt-7 flex w-full items-center justify-center rounded-[14px] px-6 py-3 text-[15px] font-semibold transition-colors ${
                p.highlight
                  ? 'bg-primary text-white shadow-sm hover:bg-terracotta-600'
                  : 'border border-stone-300 bg-white hover:bg-stone-50'
              }`}
            >
              {p.cta}
            </button>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-10 max-w-[700px] rounded-[20px] border bg-stone-50/60 p-7">
        <p className="text-center text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Tudo incluído em qualquer plano
        </p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-2.5 text-[15px]">
              <Check size={16} className="shrink-0 text-sage-500" />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="bg-stone-900">
      <div className="mx-auto flex max-w-[1140px] flex-col items-center px-4 py-16 text-center md:px-8 md:py-24">
        <h2 className="m-0 text-[clamp(2rem,3.4vw,2.9rem)] font-bold leading-[1.1] tracking-[-0.03em] text-white">
          Deixa de andar atrás da gestão.
        </h2>
        <p className="mt-[18px] max-w-[46ch] text-[1.18rem] leading-[1.55] text-stone-400">
          A Vera trata da papelada e dos lembretes. Tu só queres o prédio a
          funcionar.
        </p>
        <div className="mt-[34px] flex flex-wrap justify-center gap-3">
          <Link
            to="/sign-up"
            className="inline-flex items-center rounded-[18px] bg-primary px-6 py-[15px] text-[16px] font-semibold text-white transition-colors hover:bg-terracotta-600"
          >
            Começar grátis
          </Link>
          <a
            href="mailto:hello@verasolves.ai"
            className="inline-flex items-center rounded-[18px] border border-white/30 bg-transparent px-6 py-[15px] text-[16px] font-semibold text-white transition-colors hover:bg-white/10"
          >
            Marcar demonstração
          </a>
        </div>
        <p className="mt-[22px] text-[13px] font-medium text-stone-500">
          Grátis para o primeiro edifício · Sem cartão
        </p>
      </div>
    </section>
  );
}

function Footer() {
  const cols = [
    { h: 'Produto', items: [
      { label: 'Como funciona', href: '#como-funciona' },
      { label: 'Para condóminos', href: '#para-condóminos' },
      { label: 'Para representantes', href: '#para-representantes' },
      { label: 'Preços', href: '#preços' },
    ]},
    { h: 'Empresa', items: [
      { label: 'Contactos', href: 'mailto:hello@verasolves.ai' },
    ]},
    { h: 'Legal', items: [
      { label: 'Privacidade', href: '/privacidade' },
      { label: 'Termos', href: '/termos' },
      { label: 'RGPD', href: '/rgpd' },
    ]},
  ];
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto grid max-w-[1140px] gap-8 px-4 pb-10 pt-12 md:px-8 md:pt-16 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <img src="/vera-mark-soft.svg" width={32} height={32} alt="" />
            <span className="font-heading text-[22px] font-extrabold leading-none tracking-[-0.03em]">
              Vera<span className="text-primary">.</span>
            </span>
          </Link>
          <p className="mt-4 max-w-[28ch] text-[15px] leading-[1.55] text-stone-500">
            Problemas de condomínio, acompanhados até ao fim.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <h4 className="mb-[14px] text-[14px] font-semibold">{c.h}</h4>
            {c.items.map((item) =>
              item.href.startsWith('/') ? (
                <Link
                  key={item.label}
                  to={item.href}
                  className="mb-2.5 block text-[15px] text-muted-foreground no-underline hover:text-primary"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  className="mb-2.5 block text-[15px] text-muted-foreground no-underline hover:text-primary"
                >
                  {item.label}
                </a>
              ),
            )}
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1140px] justify-between border-t px-4 py-[22px] md:px-8 text-[13px] font-medium text-stone-400">
        <span>© 2026 Vera</span>
        <span>Feito com calma em Portugal</span>
      </div>
    </footer>
  );
}

export default function Landing() {
  return (
    <div className="overflow-x-hidden">
      <Nav />
      <Hero />
      <Strip />
      <How />
      <Audiences />
      <EmailShowcase />
      <Pricing />
      <CTA />
      <Footer />
    </div>
  );
}
