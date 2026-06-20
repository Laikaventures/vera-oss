# Vera — Design System

> Vera é um *tracker* de problemas de condomínio com IA. Os condóminos reportam
> avarias e problemas do prédio; a Vera redige emails formais para a empresa de
> gestão, monitoriza entregas e aberturas, e faz follow-up automático até haver
> resposta. App web para condóminos e representantes, com notificações por email
> e WhatsApp.

Este repositório é o sistema de design da Vera: fundações visuais (cor, tipografia,
espaçamento, sombras), tom e copy, iconografia, e *UI kits* de alta fidelidade que
recriam as superfícies do produto. Serve para gerar interfaces e materiais bem
marcados — produção ou protótipos descartáveis.

---

## 1. Contexto do produto

**O que é.** A Vera tira a fricção (e o desgaste emocional) de lidar com a empresa
de gestão do condomínio. Um residente reporta "o elevador do 5.º não funciona" em
linguagem natural; a Vera transforma isso num email formal e institucional, envia-o
à gestão, regista se foi entregue/aberto, e insiste automaticamente até obter
resposta. É um intermediário calmo e persistente.

**Dois perfis de utilizador na app:**
- **Condómino** — reporta avarias, anexa fotos, acompanha o estado. Experiência
  deve ser *calma, fiável e de baixa fricção* para pessoas não técnicas.
- **Representante** — gere o condomínio, vê os emails que a Vera redige, aprova/
  edita, acompanha o follow-up de todos os casos.

**Quem NÃO é utilizador:** a **empresa de gestão** não tem conta. É o *destinatário*
dos emails que a Vera gera — uma entidade externa, formal e institucional.

**A dualidade central do produto** (e do design):
| Dentro da app (condóminos/representantes) | Emails para a gestão |
|---|---|
| Calmo, humano, próximo | Formal, institucional, distante |
| Sans-serif (Geist) | Serif (Newsreader) |
| Terracota quente, cantos suaves | Texto a preto sobre branco, sóbrio |
| "Reportar avaria", "Já tratámos disto" | "Exmos. Senhores", "Com os melhores cumprimentos" |

### Idioma
- **Strings viradas ao utilizador:** **português europeu** (não-br). Ex: "definições",
  "a decorrer", "concluído", "anexar". Evitar gerúndios brasileiros e vocabulário br.
- **Código, tokens, nomes de ficheiro, comentários técnicos:** inglês.

### Fontes / origem deste sistema
- **Sem codebase nem Figma fornecidos** — foi pedido um sistema *greenfield* a partir
  da descrição do produto. Stack-alvo definida pelo utilizador: **React + Vite +
  TypeScript + Tailwind + shadcn/ui**. Este sistema foi desenhado para assentar
  por cima do shadcn/ui (mesma filosofia de tokens semânticos `--background`,
  `--primary`, `--border`, `--ring`, etc.), substituindo apenas os valores.
- **Direção visual escolhida pelo utilizador:** paleta âmbar/terracota quente;
  tipografia grotesca humanista com carácter; cantos suaves e generosos; só modo
  claro; superfícies a construir = app do condómino + landing.
- **Referência de tom partilhada:** lance.live.
- **Fontes:** escolhidas pelo agente (ver Visual Foundations).

---

## 2. Content fundamentals — como se escreve na Vera

A Vera fala como **um colega de confiança que trata da papelada chata por ti**.
Calma, competente, nunca alarmista. Há *dois registos* bem distintos:

### A) Dentro da app — voz da Vera (calma, próxima, PT-PT)
- **Tratamento:** informal mas respeitoso. Fala-se **"tu"** ao residente
  ("Reportaste 3 avarias", "Já tratámos disto"). A Vera refere-se a si na 1.ª pessoa
  quando age por ti ("Enviei o email à gestão", "Vou insistir amanhã").
- **Tom:** tranquilizador e factual. Reduz ansiedade. Nunca usa pontos de exclamação
  a gritar nem urgência artificial. A urgência vem dos *dados* (etiqueta "Urgente"),
  não do copy.
- **Casing:** *sentence case* em tudo — botões, títulos, etiquetas. Nunca Title Case
  nem CAPS (exceto *overlines*/eyebrows curtos com tracking largo).
- **Comprimento:** curto. Microcopy de uma linha. Verbos de ação claros:
  "Reportar avaria", "Anexar foto", "Ver email", "Insistir agora".
- **Estados, em PT-PT:**
  `Por enviar` · `Enviado` · `Entregue` · `Lido` · `Em follow-up` · `Respondido` ·
  `Resolvido`. Para insistências: `1.ª insistência`, `2.ª insistência`.
- **Exemplos reais de copy:**
  - Vazio: "Tudo calmo por aqui. Quando algo avariar, reporta e a Vera trata do resto."
  - Confirmação: "Feito. Enviei o email à gestão e aviso-te assim que responderem."
  - Follow-up: "Sem resposta há 3 dias — vou insistir hoje."
  - Resolvido: "Resolvido. 🎉 não — apenas um ✓ terracota e «Resolvido a 28 mai»."

### B) Emails para a gestão — voz institucional (formal, PT-PT formal)
- **Tratamento:** "Exmos. Senhores", 3.ª pessoa, em representação do condomínio.
- **Tom:** formal, objetivo, com datas e localização precisas. Pedido claro de ação.
- **Fecho:** "Solicito a verificação e reparação com a maior brevidade possível.",
  "Com os melhores cumprimentos,".
- **Tipografia:** sempre **serif** (Newsreader) para sinalizar o registo formal —
  contrasta deliberadamente com a sans da app.

### Emoji & símbolos
- **Emoji:** praticamente **nunca**. A calma vem do espaço e da cor, não de emoji.
  No máximo um ✓ semântico. Nunca emoji decorativo nos emails.
- **Símbolos como ícones:** o ponto "●" para prioridade, o ✓ (check) como motivo de
  marca ("verificado/resolvido"). Ícones reais = Lucide (ver Iconography).

---

## 3. Visual foundations

### Fontes (escolhidas pelo agente)
Servidas em **self-hosting** a partir de `fonts/` via `@font-face` em `colors_and_type.css`
(ficheiros variáveis `.ttf` enviados pelo utilizador).
- **Bricolage Grotesque** — *display & headings*. Grotesca editorial com carácter
  distintivo e eixo óptico; dá personalidade calorosa sem ser informal. Pesos 600/700/800.
- **Geist** — *UI & body*. Sans humanista limpa, crisp e muito legível, ótima em
  tamanhos pequenos de interface. Pesos 400/500/600/700.
- **Newsreader** — *emails formais*. Serif editorial que lê como correspondência
  oficial com a gestão, contrastando com a sans da app. Pesos 400/500.
- **Mono:** stack de sistema (`ui-monospace`) só para metadados/tokens.
> ℹ️ **Famílias:** estas três foram *escolha do agente* (o utilizador pediu "escolhe
> tu") e foram depois confirmadas com o envio dos ficheiros de fonte. São agora
> *self-hosted* a partir de `fonts/` — sem dependência de CDN para tipografia.

### Cor
- **Primária — Terracota/Âmbar** (`--terracotta-50…900`, base `500 = #CC6633`).
  Quente, humana, acolhedora. É a única cor "forte"; usa-se com parcimónia para ações
  e estados de marca, nunca como fundo de página.
- **Neutros — Pedra quente** (`--stone-50…900`). Cinzentos com um toque de quente
  (hue ~70) para combinar com a terracota; nada de cinzentos azulados frios.
- **Fundo de página:** `--background = stone-50` (#FBFAF8), um quase-branco quente.
  Superfícies/cartões a **branco puro** sobre esse fundo.
- **Semânticos, propositadamente suaves:** sálvia (sucesso), âmbar (aviso), barro/clay
  (perigo), ardósia/slate (info) — dessaturados para manter a calma.
- Tudo definido em **oklch** para harmonia perceptual; hex de referência em comentário.

### Espaçamento
- Base **4px**. Escala `--space-1…24` (4→96px). Densidade confortável, não compacta —
  o ar entre elementos faz parte da sensação de calma.

### Cantos (radii) — generosos
- `xs 6 · sm 10 · md 14 (base: inputs/botões) · lg 18 (cards) · xl 24 (painéis/sheets)
  · 2xl 32 (heros) · full`. Tudo arredondado e suave; nada de cantos a 90°.

### Sombras — suaves, com tinta quente
- Escala `xs→xl` em oklch com hue quente (60) e *spread* baixo. Elevação subtil,
  difusa, nunca dura. `--shadow-focus` = anel terracota translúcido (acessibilidade).

### Fundos, imagem e textura
- **Sem gradientes coloridos chamativos**, sem padrões/texturas pesadas. Superfícies
  lisas e quentes. Quando muito, um *wash* terracota muito suave (`--terracotta-50`)
  para destacar zonas de marca/hero.
- Imagem: fotografia quente e humana (prédios, portarias, pessoas reais), nunca
  *stock* corporativo frio. Cantos arredondados, sem filtros frios.

### Movimento
- `--ease-out` (cubic-bezier .22,1,.36,1) para entradas; durações **120/200/320ms**.
- Transições curtas e tranquilas: *fades* e pequenos *translateY*. **Sem** bounces
  exagerados nem molas — a app deve sentir-se serena.

### Estados de interação
- **Hover:** escurece um degrau (`primary` → `primary-hover/600`); em superfícies
  neutras, fundo `stone-100`.
- **Press:** escurece outro degrau (`primary-press/700`) + leve `scale(0.98)`.
- **Focus:** `--shadow-focus` (anel terracota a 35%).
- **Disabled:** `fg4` + opacidade reduzida, sem sombra.

### Cards & superfícies
- Card padrão: fundo branco, `border 1px stone-200`, `radius-lg (18px)`, `shadow-sm`.
  Hover de card clicável: `shadow-md` + borda `stone-300`. Limpo, arejado, quente.

### Transparência & blur
- Usada com moderação: barras *sticky* podem ter `backdrop-blur` leve sobre branco
  translúcido. Nunca *glassmorphism* pesado.

---

## 4. Iconography

- **Sistema:** **Lucide** — traço **2px**, pontas e junções **arredondadas**.
  Combina diretamente com os cantos suaves e o tom calmo da marca. É a mesma família
  de ícones que o ecossistema shadcn/ui usa por defeito, por isso integra-se sem atrito.
- **Como carregar:** via CDN (`unpkg.com/lucide`) nos previews/protótipos; em produção
  React usa-se o pacote `lucide-react`. **Não desenhar SVGs à mão** — usar sempre Lucide.
- **Ícones-chave do produto:** `wrench` (avaria), `mail` (email à gestão),
  `message-circle` (WhatsApp), `bell` (alertas), `building-2` (prédio),
  `check-check` (resolvido), `clock` (follow-up), `camera`/`paperclip` (foto/anexo),
  `map-pin` (local), `users` (condóminos), `send` (enviar), `shield-check` (gestão).
- **Tratamento:** dentro de "chips" quadrados de canto suave (`radius-md`), ícone
  `stone-700` sobre `stone-50`; variante de marca = `terracotta-700` sobre
  `primary-soft`. Ver `preview/iconography.html`.
- **Emoji:** não faz parte do sistema (ver Content fundamentals).
- **Marca:** o motivo é um **✓ (check)** branco dentro de um quadrado terracota de
  cantos arredondados — significa "verificado/resolvido". Ver `assets/vera-mark.svg`
  (cheio) e `assets/vera-mark-soft.svg` (variante suave). O wordmark "Vera." usa um
  ponto terracota com o mesmo significado.

---

## 5. Index — o que está neste repositório

```
README.md                 ← este ficheiro
colors_and_type.css       ← TODOS os tokens: cor (oklch), tipo, espaço, radii, sombra, motion
SKILL.md                  ← invocação como Agent Skill (Claude Code)

assets/
  vera-mark.svg           ← marca (✓ branco em quadrado terracota) — favicon/avatar
  vera-mark-soft.svg      ← variante suave (✓ terracota em fundo claro)

preview/                  ← cards do separador Design System (cada um com @dsCard group=…)
  type-display · type-body · type-scale · type-serif-email   (Type)
  colors-primary · colors-neutral · colors-semantic · colors-surfaces  (Colors)
  spacing · radius · shadows                                  (Spacing)
  buttons · inputs · controls · badges · card-issue · timeline (Components)
  logo · iconography                                          (Brand)

ui_kits/
  condomino-app/          ← app do condómino: reportar avaria + acompanhar (React/JSX)
  landing/                ← landing/marketing page (React/JSX)
```

### Como usar
- **Foundations:** importa `colors_and_type.css` e usa os tokens semânticos
  (`--primary`, `--fg1`, `--surface`, `--radius-lg`, …). Mapeiam 1:1 ao modelo do
  shadcn/ui.
- **UI kits:** abre `ui_kits/<produto>/index.html` para ver o protótipo interativo;
  os componentes JSX são modulares e reutilizáveis.
- **Previews:** cada ficheiro em `preview/` é um *card* isolado do separador Design
  System — não são componentes de produção, são especímenes.
