/* ============================================================
   Vera — Landing (marketing) · sections
   Cosmetic recreation for design work. Loaded after React+Babel.
   ============================================================ */
const { useState, useEffect, useLayoutEffect } = React;

function LIcon({ name, size = 20, stroke = 2, className = "", style = {} }) {
  return <i data-lucide={name} className={"v-icon " + className}
    style={{ width: size, height: size, strokeWidth: stroke, display: "inline-flex", ...style }} />;
}
function useLucide() {
  useLayoutEffect(() => { if (window.lucide) window.lucide.createIcons(); });
}

/* ---------- Nav ---------- */
function Nav() {
  const links = ["Como funciona", "Para condóminos", "Para representantes", "Preços"];
  return (
    <header className="l-nav">
      <div className="l-nav-inner">
        <a className="l-brand" href="#top">
          <img src="../../assets/vera-mark-soft.svg" width="34" height="34" alt="" />
          <span className="l-wm">Vera<span className="l-wm-dot">.</span></span>
        </a>
        <nav className="l-nav-links">
          {links.map(l => <a key={l} href="#" className="l-nav-link">{l}</a>)}
        </nav>
        <div className="l-nav-cta">
          <a href="#" className="l-link-quiet">Entrar</a>
          <button className="l-btn l-btn-primary l-btn-sm">Começar grátis</button>
        </div>
      </div>
    </header>
  );
}

/* ---------- Hero ---------- */
function Hero() {
  return (
    <section className="l-hero" id="top">
      <div className="l-hero-copy">
        <span className="l-eyebrow"><span className="l-eyebrow-dot" /> Gestão de avarias com IA</span>
        <h1 className="l-h1">As avarias do prédio,<br/>tratadas até ao fim.</h1>
        <p className="l-lead">
          Reportas o problema em segundos. A Vera redige o email formal para a empresa
          de gestão, confirma que foi lido e insiste sozinha até haver resposta.
        </p>
        <div className="l-hero-actions">
          <button className="l-btn l-btn-primary l-btn-lg">Reportar a primeira avaria</button>
          <button className="l-btn l-btn-ghost l-btn-lg"><LIcon name="play" size={17} /> Ver como funciona</button>
        </div>
        <ul className="l-hero-trust">
          <li><LIcon name="mail-check" size={16} /> Emails formais automáticos</li>
          <li><LIcon name="bell" size={16} /> Avisos por email e WhatsApp</li>
          <li><LIcon name="repeat-2" size={16} /> Follow-up até resolver</li>
        </ul>
      </div>
      <div className="l-hero-art">
        <HeroCard />
      </div>
    </section>
  );
}

/* The little floating product proof inside the hero */
function HeroCard() {
  return (
    <div className="l-proof">
      <div className="l-proof-top">
        <span className="l-proof-icon"><LIcon name="wrench" size={17} /></span>
        <div className="l-proof-head">
          <strong>Elevador parado no Bloco B</strong>
          <span>Bloco B · 5.º andar · reportado há 3 dias</span>
        </div>
        <span className="l-prio">Urgente</span>
      </div>
      <ol className="l-proof-tl">
        <li className="done"><span /> Email enviado à gestão <em>seg, 09:14</em></li>
        <li className="done"><span /> Entregue e lido <em>seg, 11:02</em></li>
        <li className="active"><span /> Sem resposta — Vera insistiu <em>qua, 09:00</em></li>
        <li className="todo"><span /> Resolução confirmada</li>
      </ol>
      <div className="l-proof-foot">
        <LIcon name="sparkles" size={15} />
        <p>“Sem resposta há 3 dias — vou insistir hoje.”</p>
      </div>
    </div>
  );
}

/* ---------- Logos / trust strip ---------- */
function Strip() {
  return (
    <div className="l-strip">
      <span>A acompanhar avarias em</span>
      <strong>1.240+</strong><span>frações</span>
      <i className="l-strip-sep" />
      <strong>96%</strong><span>com resposta da gestão</span>
      <i className="l-strip-sep" />
      <strong>2,3 dias</strong><span>tempo médio até resposta</span>
    </div>
  );
}

/* ---------- How it works ---------- */
function How() {
  const steps = [
    { icon: "message-square-text", t: "Reportas por palavras tuas", d: "Descreve a avaria como falarias com um vizinho. Foto opcional. A Vera trata da formalidade." },
    { icon: "file-pen", t: "A Vera redige o email formal", d: "Um email institucional, com datas e localização precisas, dirigido à empresa de gestão." },
    { icon: "radar", t: "Monitoriza entrega e abertura", d: "Sabes quando foi entregue e lido. Nada se perde numa caixa de entrada." },
    { icon: "repeat-2", t: "Insiste até haver resposta", d: "Sem resposta? A Vera faz follow-up sozinha e mantém-te a par por email e WhatsApp." },
  ];
  return (
    <section className="l-section" id="how">
      <div className="l-section-head">
        <span className="l-eyebrow l-eyebrow-c"><span className="l-eyebrow-dot" /> Como funciona</span>
        <h2 className="l-h2">Do desabafo no grupo do prédio<br/>a um processo que se resolve.</h2>
      </div>
      <div className="l-steps">
        {steps.map((s, i) => (
          <article className="l-step" key={s.t}>
            <span className="l-step-n">{String(i + 1).padStart(2, "0")}</span>
            <span className="l-step-icon"><LIcon name={s.icon} size={22} /></span>
            <h3 className="l-step-t">{s.t}</h3>
            <p className="l-step-d">{s.d}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- Two audiences ---------- */
function Audiences() {
  return (
    <section className="l-section l-section-tint" id="audiences">
      <div className="l-aud">
        <article className="l-aud-card">
          <span className="l-aud-tag"><LIcon name="home" size={15} /> Condóminos</span>
          <h3 className="l-aud-t">Reporta e esquece.<br/>A Vera acompanha por ti.</h3>
          <ul className="l-aud-list">
            <li><LIcon name="check" size={17} /> Reportar uma avaria em segundos</li>
            <li><LIcon name="check" size={17} /> Ver o estado de cada caso, sempre claro</li>
            <li><LIcon name="check" size={17} /> Avisos quando há novidades</li>
          </ul>
          <a href="#" className="l-link">Criar conta de condómino <LIcon name="arrow-right" size={16} /></a>
        </article>
        <article className="l-aud-card l-aud-card-alt">
          <span className="l-aud-tag"><LIcon name="clipboard-list" size={15} /> Representantes</span>
          <h3 className="l-aud-t">Uma vista geral<br/>de tudo o que está em aberto.</h3>
          <ul className="l-aud-list">
            <li><LIcon name="check" size={17} /> Todas as avarias do edifício num só sítio</li>
            <li><LIcon name="check" size={17} /> Vê os emails que a Vera enviou à gestão</li>
            <li><LIcon name="check" size={17} /> Histórico e prova de cada follow-up</li>
          </ul>
          <a href="#" className="l-link">Falar com a equipa <LIcon name="arrow-right" size={16} /></a>
        </article>
      </div>
    </section>
  );
}

/* ---------- Email showcase (the formal voice) ---------- */
function EmailShowcase() {
  return (
    <section className="l-section" id="email">
      <div className="l-email-wrap">
        <div className="l-email-copy">
          <span className="l-eyebrow"><span className="l-eyebrow-dot" /> A voz formal</span>
          <h2 className="l-h2">Tu falas à vontade.<br/>A Vera escreve a sério.</h2>
          <p className="l-lead l-lead-sm">
            A empresa de gestão recebe um email institucional, claro e datado — do tipo
            a que é obrigada a responder. Tu nunca tens de o escrever.
          </p>
          <div className="l-email-note">
            <LIcon name="corner-down-right" size={16} />
            <span>O teu reporte: <em>“o botão do elevador do 5.º não funciona”</em></span>
          </div>
        </div>
        <figure className="l-email">
          <div className="l-email-head">
            <span><b>Para</b> Gestão Atlântico, Lda.</span>
            <span><b>Assunto</b> Avaria — botão do elevador, 5.º andar, Bloco B</span>
          </div>
          <div className="l-email-body">
            <p>Exmos. Senhores,</p>
            <p>
              Na qualidade de representante do condomínio do edifício sito na Rua das
              Oliveiras, n.º 14, venho por este meio reportar uma avaria no botão de
              chamada do elevador, no 5.º andar do Bloco B, detetada a 25 de maio de 2026.
            </p>
            <p>
              Solicito a verificação e reparação com a maior brevidade possível, dada a
              utilização diária do equipamento pelos residentes.
            </p>
            <p>Com os melhores cumprimentos,<br/>A Representação do Condomínio</p>
          </div>
        </figure>
      </div>
    </section>
  );
}

/* ---------- CTA ---------- */
function CTA() {
  return (
    <section className="l-cta">
      <div className="l-cta-inner">
        <h2 className="l-cta-h">Deixa de andar atrás da gestão.</h2>
        <p className="l-cta-sub">A Vera trata da papelada e dos lembretes. Tu só queres o prédio a funcionar.</p>
        <div className="l-cta-actions">
          <button className="l-btn l-btn-primary l-btn-lg">Começar grátis</button>
          <button className="l-btn l-btn-on-dark l-btn-lg">Marcar demonstração</button>
        </div>
        <p className="l-cta-fine">Grátis para o primeiro edifício · Sem cartão</p>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */
function Footer() {
  const cols = [
    { h: "Produto", items: ["Como funciona", "Para condóminos", "Para representantes", "Preços"] },
    { h: "Empresa", items: ["Sobre", "Contactos", "Blog"] },
    { h: "Legal", items: ["Privacidade", "Termos", "RGPD"] },
  ];
  return (
    <footer className="l-foot">
      <div className="l-foot-inner">
        <div className="l-foot-brand">
          <a className="l-brand" href="#top">
            <img src="../../assets/vera-mark-soft.svg" width="32" height="32" alt="" />
            <span className="l-wm">Vera<span className="l-wm-dot">.</span></span>
          </a>
          <p>Problemas de condomínio, acompanhados até ao fim.</p>
        </div>
        {cols.map(c => (
          <div className="l-foot-col" key={c.h}>
            <h4>{c.h}</h4>
            {c.items.map(i => <a key={i} href="#">{i}</a>)}
          </div>
        ))}
      </div>
      <div className="l-foot-base">
        <span>© 2026 Vera</span>
        <span>Feito com calma em Portugal</span>
      </div>
    </footer>
  );
}

function Landing() {
  useLucide();
  return (
    <div className="l-page">
      <Nav />
      <Hero />
      <Strip />
      <How />
      <Audiences />
      <EmailShowcase />
      <CTA />
      <Footer />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<Landing />);
