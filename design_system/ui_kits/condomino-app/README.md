# Vera — UI Kit · App do condómino

High-fidelity, interactive recreation of Vera's resident-facing web app. Built
React + Babel (in-browser) on the shared foundations in `colors_and_type.css`.
This is a **cosmetic recreation** for design work — not production code.

## Run it
Open `index.html`. The shell loads React, Babel, Lucide, then `components.jsx`
and `app.jsx`. All styling lives in the big `<style>` block in `index.html`
(class prefix `v-`), driven by the design-system tokens.

## The flow (click-through)
1. **Login** — wordmark, email + password, "Entrar". Any submit logs you in.
2. **Início (home)** — greeting, Vera summary banner, segmented A decorrer / Resolvidos,
   issue list, "Reportar avaria" FAB, bottom nav.
3. **Reportar avaria** — multi-field form (título, local, categoria, prioridade,
   descrição, foto). "Continuar" → email review.
4. **Rever email** — shows the **formal serif email** Vera drafted to the
   management company before sending. "Enviar à gestão" → toast + back home.
5. **Detalhe do caso** — status, description, the sent email, and a **timeline**
   of Vera's automated tracking (enviado → entregue → lido → follow-up → resolvido).

## Components (`components.jsx`)
| Component | Notes |
|---|---|
| `Icon` / `useLucide` | Lucide icons via `<i data-lucide>`, re-rendered each paint |
| `Button` | variants: `primary` `soft` `ghost` `secondary`; sizes `sm` `md` `lg`; `full` |
| `StatusPill` | maps Vera's lifecycle states → tone (neutral/info/warning/success) |
| `Priority` | `urgente` `normal` `baixa` tags |
| `Avatar` | initials chip |
| `Field` / `TextInput` / `TextArea` | labelled form controls |
| `Segmented` | tab-style segmented control |
| `IssueCard` | list row: icon, title, location, status pill, chevron |
| `Timeline` | vertical tracking timeline with done/active(pulse)/todo states |
| `EmailSheet` | the formal serif email rendered for review |

## Voice in this kit
- App chrome is **calm European Portuguese**, second person, low-friction:
  "Reportar avaria", "A Vera está a acompanhar a gestão por ti."
- The **email sheet** flips register entirely — formal serif, "Exmos. Senhores",
  "Com os melhores cumprimentos". This sans↔serif contrast is the core brand idea.

## Known simplifications
- No real auth/state persistence; navigation is local React state.
- The representante profile and WhatsApp channel are out of scope for this kit.
- Photos are mocked (toggle state, no upload).
