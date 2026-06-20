/* ============================================================
   Vera — Condómino App · screens + interactive shell
   Calm, low-friction flow: entrar → início → reportar → acompanhar
   ============================================================ */

/* ---------- Seed data ---------- */
const SEED_ISSUES = [
  {
    id: "i1", icon: "wrench", title: "Elevador parado no Bloco B", location: "Bloco B · 5.º andar",
    ago: "há 3 dias", status: "follow_up", followUp: "2.ª", priority: "urgente",
    description: "O botão do 5.º andar não responde desde dia 28. O elevador não para no piso.",
    email: {
      to: "Gestão Predileta, Lda.", subject: "Anomalia no elevador — Bloco B",
      body: [
        "Exmos. Senhores,",
        "Venho por este meio reportar uma anomalia no elevador do Bloco B: o botão do 5.º andar não responde desde 28 de maio, não sendo possível parar nesse piso.",
        "Solicito a verificação e reparação com a maior brevidade possível, dada a evidente limitação de acessibilidade que esta avaria implica.",
        "Com os melhores cumprimentos,",
        "Em representação do Condomínio da Rua das Oliveiras, 14",
      ],
    },
    timeline: [
      { state: "done", label: "Reportado por ti", meta: "28 mai · 09:14" },
      { state: "done", label: "Email enviado à gestão", meta: "28 mai · 09:14", note: "A Vera redigiu e enviou o pedido formal." },
      { state: "done", label: "Entregue e lido", meta: "28 mai · 11:02" },
      { state: "active", label: "Sem resposta — em follow-up", meta: "agora", note: "Sem resposta há 3 dias. A Vera insiste hoje (2.ª)." },
      { state: "todo", label: "Resposta da gestão" },
      { state: "todo", label: "Resolvido" },
    ],
  },
  {
    id: "i2", icon: "door-closed", title: "A porta da entrada não fecha sozinha", location: "Bloco A · Hall",
    ago: "há 1 dia", status: "lido", followUp: null, priority: "normal",
    description: "A mola da porta principal está fraca; a porta fica entreaberta e qualquer pessoa entra.",
    email: {
      to: "Gestão Predileta, Lda.", subject: "Mola da porta de entrada — Bloco A",
      body: [
        "Exmos. Senhores,",
        "Reporto que a porta de entrada do Bloco A deixou de fechar automaticamente, permanecendo entreaberta. A situação representa um risco de segurança para os condóminos.",
        "Agradeço a substituição ou afinação da mola com a brevidade possível.",
        "Com os melhores cumprimentos,",
        "Em representação do Condomínio da Rua das Oliveiras, 14",
      ],
    },
    timeline: [
      { state: "done", label: "Reportado por ti", meta: "29 mai · 18:40" },
      { state: "done", label: "Email enviado à gestão", meta: "29 mai · 18:40" },
      { state: "active", label: "Lido pela gestão", meta: "30 mai · 08:12", note: "Lido. A Vera aguarda resposta até amanhã antes de insistir." },
      { state: "todo", label: "Resposta da gestão" },
      { state: "todo", label: "Resolvido" },
    ],
  },
  {
    id: "i3", icon: "lightbulb", title: "Luz da garagem fundida", location: "Garagem · Piso -1",
    ago: "há 2 semanas", status: "resolvido", followUp: null, priority: "baixa",
    description: "Duas lâmpadas fundidas junto aos lugares 12–18.",
    email: {
      to: "Gestão Predileta, Lda.", subject: "Iluminação da garagem — Piso -1",
      body: [
        "Exmos. Senhores,",
        "Informo que duas luminárias da garagem (Piso -1, junto aos lugares 12 a 18) se encontram fundidas.",
        "Solicito a respetiva substituição.",
        "Com os melhores cumprimentos,",
        "Em representação do Condomínio da Rua das Oliveiras, 14",
      ],
    },
    timeline: [
      { state: "done", label: "Reportado por ti", meta: "14 mai" },
      { state: "done", label: "Email enviado à gestão", meta: "14 mai" },
      { state: "done", label: "Resposta da gestão", meta: "16 mai", note: "«Intervenção agendada para 17 mai.»" },
      { state: "done", label: "Resolvido", meta: "17 mai", note: "Confirmado por ti." },
    ],
  },
];

const BLOCOS = ["Bloco A", "Bloco B", "Bloco C"];
const ZONAS = ["Hall / Entrada", "Elevador", "Escadas", "Garagem", "Cobertura", "Espaços comuns", "Outro"];

/* ============================================================
   App shell
   ============================================================ */
function App() {
  const [screen, setScreen] = useState("login");      // login | home | report | detail
  const [issues, setIssues] = useState(SEED_ISSUES);
  const [activeId, setActiveId] = useState(null);
  const [tab, setTab] = useState("inicio");
  const [toast, setToast] = useState(null);
  useLucide();

  const active = issues.find(i => i.id === activeId);

  function openIssue(id) { setActiveId(id); setScreen("detail"); }
  function showToast(msg) { setToast(msg); setTimeout(() => setToast(null), 2600); }

  function submitReport(draft) {
    const id = "i" + (issues.length + 1);
    const newIssue = {
      id, icon: draft.icon || "wrench", title: draft.title, location: `${draft.bloco} · ${draft.zona}`,
      ago: "agora", status: "enviado", followUp: null, priority: draft.priority,
      description: draft.description, email: draft.email,
      timeline: [
        { state: "done", label: "Reportado por ti", meta: "agora" },
        { state: "active", label: "Email enviado à gestão", meta: "agora", note: "A Vera redigiu e enviou o pedido formal." },
        { state: "todo", label: "Entregue e lido" },
        { state: "todo", label: "Resposta da gestão" },
        { state: "todo", label: "Resolvido" },
      ],
    };
    setIssues([newIssue, ...issues]);
    setScreen("home");
    setActiveId(id);
    showToast("Feito. Enviei o email à gestão e aviso-te assim que responderem.");
  }

  return (
    <div className="v-app">
      <div className="v-phone">
        {screen === "login" && <LoginScreen onEnter={() => { setScreen("home"); }} />}
        {screen === "home" && (
          <HomeScreen issues={issues} tab={tab} setTab={setTab}
            onOpen={openIssue} onReport={() => setScreen("report")} />
        )}
        {screen === "report" && (
          <ReportScreen onCancel={() => setScreen("home")} onSubmit={submitReport} />
        )}
        {screen === "detail" && active && (
          <DetailScreen issue={active} onBack={() => setScreen("home")} />
        )}
        {toast && (
          <div className="v-toast"><Icon name="check-circle-2" size={18} />{toast}</div>
        )}
      </div>
    </div>
  );
}

/* ---------- Login ---------- */
function LoginScreen({ onEnter }) {
  useLucide();
  return (
    <div className="v-screen v-login">
      <div className="v-login-top">
        <img src="../../assets/vera-mark.svg" width="52" height="52" alt="Vera" />
        <h1 className="v-wm">Vera<span>.</span></h1>
        <p className="v-login-tag">O teu condomínio, sem o desgaste. Reporta uma avaria e a Vera trata do resto.</p>
      </div>
      <form className="v-login-form" onSubmit={(e) => { e.preventDefault(); onEnter(); }}>
        <Field label="Email">
          <TextInput type="email" placeholder="nome@email.pt" defaultValue="joao.pereira@email.pt" />
        </Field>
        <Field label="Palavra-passe">
          <TextInput type="password" placeholder="••••••••" defaultValue="vera1234" />
        </Field>
        <Button variant="primary" size="lg" full type="submit" iconRight="arrow-right">Entrar</Button>
        <p className="v-login-alt">Sou <a href="#">representante do condomínio</a></p>
      </form>
      <p className="v-login-foot">Notificações por email e WhatsApp · sem app para instalar</p>
    </div>
  );
}

/* ---------- Home ---------- */
function HomeScreen({ issues, tab, setTab, onOpen, onReport }) {
  useLucide();
  const open = issues.filter(i => i.status !== "resolvido");
  const done = issues.filter(i => i.status === "resolvido");
  const list = tab === "resolvidos" ? done : open;

  return (
    <div className="v-screen">
      <header className="v-head">
        <div className="v-head-row">
          <div>
            <p className="v-head-hi">Olá, João</p>
            <p className="v-head-sub">Rua das Oliveiras, 14 · Bloco A, 3.º Dto</p>
          </div>
          <button className="v-head-bell"><Icon name="bell" size={20} /><span className="v-bell-dot" /></button>
        </div>
        <div className="v-summary">
          <Icon name="shield-check" size={18} />
          {open.length > 0
            ? <span><b>{open.length} {open.length === 1 ? "caso" : "casos"}</b> a decorrer. A Vera está a acompanhar a gestão por ti.</span>
            : <span>Tudo calmo por aqui. A Vera avisa-te se algo precisar de atenção.</span>}
        </div>
      </header>

      <div className="v-body">
        <div className="v-segwrap">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[{ value: "inicio", label: `A decorrer (${open.length})` }, { value: "resolvidos", label: `Resolvidos (${done.length})` }]}
          />
        </div>

        {list.length === 0 ? (
          <div className="v-empty">
            <span className="v-empty-icon"><Icon name="check-check" size={26} /></span>
            <p className="v-empty-title">Tudo calmo por aqui</p>
            <p className="v-empty-sub">Quando algo avariar no prédio, reporta e a Vera redige o email à gestão.</p>
          </div>
        ) : (
          <div className="v-list">
            {list.map(i => <IssueCard key={i.id} issue={i} onClick={() => onOpen(i.id)} />)}
          </div>
        )}
      </div>

      <button className="v-fab" onClick={onReport}><Icon name="plus" size={22} stroke={2.4} />Reportar avaria</button>

      <BottomNav active="inicio" />
    </div>
  );
}

/* ---------- Report flow ---------- */
function ReportScreen({ onCancel, onSubmit }) {
  useLucide();
  const [step, setStep] = useState(1);    // 1 describe · 2 review email
  const [desc, setDesc] = useState("");
  const [bloco, setBloco] = useState("Bloco A");
  const [zona, setZona] = useState("Elevador");
  const [priority, setPriority] = useState("normal");
  const [photo, setPhoto] = useState(false);

  const title = desc.trim()
    ? desc.trim().split(/[.\n]/)[0].slice(0, 60)
    : "Nova avaria";

  const email = {
    to: "Gestão Predileta, Lda.",
    subject: `${zona} — ${bloco}`,
    body: [
      "Exmos. Senhores,",
      `Venho por este meio reportar a seguinte situação em ${bloco} (${zona}): ${desc.trim() || "[descrição da avaria]"}.`,
      priority === "urgente"
        ? "Dada a urgência da situação, solicito a verificação e reparação com a máxima brevidade possível."
        : "Solicito a verificação e resolução logo que seja possível.",
      "Com os melhores cumprimentos,",
      "Em representação do Condomínio da Rua das Oliveiras, 14",
    ],
  };

  return (
    <div className="v-screen">
      <header className="v-subhead">
        <button className="v-iconbtn" onClick={step === 1 ? onCancel : () => setStep(1)}>
          <Icon name={step === 1 ? "x" : "arrow-left"} size={20} />
        </button>
        <span className="v-subhead-title">{step === 1 ? "Reportar avaria" : "Rever o email"}</span>
        <span className="v-step">{step}/2</span>
      </header>

      {step === 1 && (
        <div className="v-body v-form">
          <Field label="O que se passa?" hint="Escreve como se contasses a um vizinho. A Vera formaliza depois.">
            <TextArea rows={4} placeholder="Ex: O botão do 5.º andar do elevador não funciona…"
              value={desc} onChange={e => setDesc(e.target.value)} autoFocus />
          </Field>
          <div className="v-form-2col">
            <Field label="Bloco">
              <div className="v-select"><select value={bloco} onChange={e => setBloco(e.target.value)}>{BLOCOS.map(b => <option key={b}>{b}</option>)}</select><Icon name="chevron-down" size={16} /></div>
            </Field>
            <Field label="Zona">
              <div className="v-select"><select value={zona} onChange={e => setZona(e.target.value)}>{ZONAS.map(z => <option key={z}>{z}</option>)}</select><Icon name="chevron-down" size={16} /></div>
            </Field>
          </div>
          <Field label="Prioridade">
            <Segmented value={priority} onChange={setPriority}
              options={[{ value: "baixa", label: "Baixa" }, { value: "normal", label: "Normal" }, { value: "urgente", label: "Urgente" }]} />
          </Field>
          <button className={"v-photo" + (photo ? " is-on" : "")} onClick={() => setPhoto(!photo)}>
            <Icon name={photo ? "image" : "camera"} size={20} />
            {photo ? "Foto anexada · IMG_2843.jpg" : "Anexar foto (opcional)"}
            {photo && <Icon name="check" size={16} className="v-photo-ok" />}
          </button>
          <div className="v-form-cta">
            <Button variant="primary" size="lg" full iconRight="arrow-right" disabled={!desc.trim()} onClick={() => setStep(2)}>
              A Vera redige o email
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="v-body">
          <div className="v-review-note">
            <Icon name="sparkles" size={16} />
            <span>A Vera transformou a tua descrição num pedido formal. Revê e envia — ou edita o que quiseres.</span>
          </div>
          <EmailSheet email={email} />
          <div className="v-review-meta">
            <span><Icon name="mail" size={15} /> Enviado por email</span>
            <span><Icon name="message-circle" size={15} /> Aviso por WhatsApp</span>
            <span><Icon name="clock" size={15} /> Follow-up automático</span>
          </div>
          <div className="v-form-cta v-form-cta-row">
            <Button variant="ghost" size="lg" icon="pencil">Editar</Button>
            <Button variant="primary" size="lg" full icon="send" onClick={() => onSubmit({ title, bloco, zona, priority, description: desc.trim(), email, icon: zona === "Elevador" ? "wrench" : "alert-circle" })}>
              Enviar à gestão
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Issue detail ---------- */
function DetailScreen({ issue, onBack }) {
  useLucide();
  return (
    <div className="v-screen">
      <header className="v-subhead">
        <button className="v-iconbtn" onClick={onBack}><Icon name="arrow-left" size={20} /></button>
        <span className="v-subhead-title">Detalhe do caso</span>
        <button className="v-iconbtn"><Icon name="more-horizontal" size={20} /></button>
      </header>

      <div className="v-body v-detail">
        <div className="v-detail-head">
          <div className="v-detail-titlerow">
            <h2>{issue.title}</h2>
            {issue.priority === "urgente" && issue.status !== "resolvido" && <Priority level="urgente" />}
          </div>
          <p className="v-detail-loc"><Icon name="map-pin" size={15} />{issue.location} · {issue.ago}</p>
          <div className="v-detail-status"><StatusPill status={issue.status} sub={issue.followUp} /></div>
          <p className="v-detail-desc">{issue.description}</p>
        </div>

        <section className="v-section">
          <h3 className="v-section-h">Acompanhamento</h3>
          <Timeline steps={issue.timeline} />
        </section>

        <section className="v-section">
          <h3 className="v-section-h">Email enviado à gestão</h3>
          <EmailSheet email={issue.email} />
        </section>

        {issue.status !== "resolvido" && (
          <div className="v-detail-cta">
            <Button variant="soft" size="lg" icon="clock" full>Insistir agora com a gestão</Button>
            <Button variant="ghost" size="lg" icon="check-check" full>Marcar como resolvido</Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Bottom nav ---------- */
function BottomNav({ active }) {
  useLucide();
  const items = [
    { id: "inicio", icon: "home", label: "Início" },
    { id: "casos", icon: "list-checks", label: "Casos" },
    { id: "predio", icon: "building-2", label: "Prédio" },
    { id: "perfil", icon: "user", label: "Perfil" },
  ];
  return (
    <nav className="v-nav">
      {items.map(it => (
        <button key={it.id} className={"v-nav-item" + (it.id === active ? " is-active" : "")}>
          <Icon name={it.icon} size={21} />
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
