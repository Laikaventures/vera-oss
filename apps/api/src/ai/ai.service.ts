import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

function cleanJson(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
  }
  return cleaned;
}

interface DraftEmailInput {
  buildingAddress: string;
  empresaName: string;
  issueTitle: string;
  issueDescription: string;
  issueLocation?: string;
  issueUrgency: string;
  followupNumber: number;
  previousEmailsSummary?: string;
}

interface DraftEmailOutput {
  subject: string;
  bodyHtml: string;
}

@Injectable()
export class AiService {
  // Text generation/analysis runs on DeepSeek (OpenAI-compatible chat API).
  // DeepSeek has no vision/audio, so the multimodal calls (audio transcription,
  // PDF/image extraction, quote comparison) stay on Gemini.
  private genAI: GoogleGenerativeAI;
  private readonly deepseekKey: string;
  private readonly deepseekModel: string;
  private readonly deepseekBaseUrl: string;

  constructor(private configService: ConfigService) {
    this.genAI = new GoogleGenerativeAI(
      this.configService.get<string>('GEMINI_API_KEY') || '',
    );
    this.deepseekKey = this.configService.get<string>('DEEPSEEK_API_KEY') || '';
    this.deepseekModel =
      this.configService.get<string>('DEEPSEEK_MODEL') || 'deepseek-chat';
    this.deepseekBaseUrl =
      this.configService.get<string>('DEEPSEEK_BASE_URL') ||
      'https://api.deepseek.com';
  }

  /**
   * One-shot DeepSeek chat completion. Pass json:true to force a JSON object
   * response (the prompt must mention "JSON", which all callers do).
   */
  private async chat(prompt: string, opts: { json?: boolean } = {}): Promise<string> {
    const res = await fetch(`${this.deepseekBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.deepseekKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.deepseekModel,
        messages: [{ role: 'user', content: prompt }],
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`DeepSeek ${res.status}: ${body}`);
    }
    const data: any = await res.json();
    return (data.choices?.[0]?.message?.content || '').trim();
  }

  async draftEmail(input: DraftEmailInput): Promise<DraftEmailOutput> {
    const toneInstruction = this.getToneInstruction(input.followupNumber);

    const prompt = `Redige um email formal em português de Portugal para a empresa de gestão de condomínio reportar/acompanhar um problema no prédio.

CONTEXTO:
- Morada do prédio: ${input.buildingAddress}
- Empresa de gestão: ${input.empresaName}
- Problema: ${input.issueTitle}
- Descrição: ${input.issueDescription}
${input.issueLocation ? `- Localização: ${input.issueLocation}` : ''}
- Urgência: ${input.issueUrgency === 'critical' ? 'CRÍTICA' : input.issueUrgency === 'normal' ? 'Normal' : 'Baixa'}
- Este é o ${input.followupNumber === 0 ? 'primeiro contacto' : `follow-up nº ${input.followupNumber}`}
${input.previousEmailsSummary ? `- Resumo de comunicações anteriores: ${input.previousEmailsSummary}` : ''}

TOM: ${toneInstruction}

REPRESENTAÇÃO (importante):
- Escreve na perspetiva de um residente (condómino ou representante) que reporta o problema — NUNCA em nome do condomínio enquanto órgão ou assembleia, pois um residente não tem mandato para falar pelo condomínio.
- NÃO incluas rodapé, disclaimer nem assinatura: a indicação de que a Vera contacta em nome do seu cliente é acrescentada automaticamente, fora do teu texto.

FORMATO DE RESPOSTA (JSON):
{
  "subject": "Assunto do email",
  "bodyHtml": "<p>Corpo do email em HTML simples</p>"
}

Responde APENAS com o JSON, sem markdown, sem backticks.`;

    const text = await this.chat(prompt, { json: true });

    const parsed = JSON.parse(cleanJson(text));
    return {
      subject: parsed.subject,
      bodyHtml: parsed.bodyHtml,
    };
  }

  async parseWhatsAppMessage(message: string): Promise<{
    isIssue: boolean;
    title: string;
    description: string;
    location: string | null;
    urgency: 'critical' | 'normal' | 'low';
  }> {
    const prompt = `Analisa esta mensagem de WhatsApp de um condómino. Determina se é um reporte de problema/avaria no prédio ou se é uma mensagem casual (cumprimento, agradecimento, pergunta geral, conversa).

MENSAGEM: "${message}"

Se NÃO for um reporte de problema, responde:
{"isIssue": false, "title": "", "description": "", "location": null, "urgency": "normal"}

Se FOR um reporte de problema, extrai:
- isIssue: true
- title: título curto do problema (máx 60 caracteres)
- description: descrição completa do problema
- location: localização no prédio (elevador, garagem, hall, telhado, etc.) ou null se não mencionado
- urgency: "critical" (fuga de água, incêndio, elevador avariado, segurança), "normal" (luz fundida, porta partida), ou "low" (pintura, limpeza, estética)

Exemplos de mensagens que NÃO são reportes: "obrigado", "ok", "bom dia", "como funciona?", "olá", "tudo bem?", "quando vai ser resolvido?"

Responde APENAS com o JSON, sem markdown, sem backticks.`;

    const text = await this.chat(prompt, { json: true });
    return JSON.parse(cleanJson(text));
  }

  async transcribeAudio(audioUrl: string, twilioSid: string, twilioToken: string): Promise<string> {
    const response = await fetch(audioUrl, {
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64'),
      },
    });
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const contentType = response.headers.get('content-type') || 'audio/ogg';

    // Audio — Gemini (DeepSeek has no audio support).
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent([
      { inlineData: { mimeType: contentType, data: base64 } },
      'Transcreve esta mensagem de voz em português. Responde APENAS com o texto transcrito, sem aspas, sem explicação.',
    ]);
    return result.response.text().trim();
  }

  async categorizeIssue(title: string, description: string): Promise<string> {
    const prompt = `Categoriza esta ocorrência de condomínio numa das categorias abaixo.

TÍTULO: "${title}"
DESCRIÇÃO: "${description}"

CATEGORIAS (responde APENAS com o valor entre aspas):
"elevador" — problemas com elevador
"canalizacao" — tubos, fugas, água, esgotos
"eletricidade" — luz, quadro elétrico, tomadas
"estrutura" — paredes, chão, fissuras, fundações
"pintura" — pintura descascada, manchas, grafitti
"limpeza" — limpeza de espaços comuns
"seguranca" — fechaduras, portas, câmaras, incêndio
"jardim_exterior" — jardim, pátio, fachada exterior
"garagem" — garagem, portão, estacionamento
"telhado_cobertura" — telhado, terraço, infiltrações pelo topo
"equipamentos_comuns" — intercomunicador, antena, aquecimento central
"outro" — não se enquadra nas anteriores

Responde APENAS com a categoria, sem aspas, sem explicação.`;

    return (await this.chat(prompt)).trim();
  }

  async findDuplicates(
    title: string,
    description: string,
    existingIssues: Array<{ id: string; title: string; description: string; status: string }>,
  ): Promise<Array<{ id: string; title: string; similarity: number }>> {
    if (existingIssues.length === 0) return [];

    const issueList = existingIssues
      .map((i) => `ID:${i.id} | "${i.title}" | ${i.status}`)
      .join('\n');

    const prompt = `Compara esta nova ocorrência com as existentes e identifica possíveis duplicados.

NOVA OCORRÊNCIA:
Título: "${title}"
Descrição: "${description}"

OCORRÊNCIAS EXISTENTES:
${issueList}

Responde com um objeto JSON com a chave "duplicates": um array das ocorrências que são provavelmente o mesmo problema (similaridade > 0.7).
Formato: {"duplicates": [{"id": "...", "title": "...", "similarity": 0.9}]}
Se não houver duplicados, responde com: {"duplicates": []}

Responde APENAS com o JSON, sem markdown, sem backticks.`;

    const text = await this.chat(prompt, { json: true });
    try {
      const parsed = JSON.parse(cleanJson(text));
      return Array.isArray(parsed) ? parsed : parsed.duplicates || [];
    } catch {
      return [];
    }
  }

  async detectAndTranslate(text: string): Promise<{
    originalLanguage: string;
    isPortuguese: boolean;
    translated: string;
  }> {
    const prompt = `Deteta a língua deste texto e, se não for português de Portugal, traduz para português de Portugal.

TEXTO: "${text}"

FORMATO (JSON):
{"originalLanguage": "código ISO (pt, en, fr, es, etc.)", "isPortuguese": true/false, "translated": "texto em português de Portugal (ou o original se já estiver em PT)"}

Responde APENAS com o JSON, sem markdown.`;
    try {
      return JSON.parse(cleanJson(await this.chat(prompt, { json: true })));
    } catch {
      return { originalLanguage: 'pt', isPortuguese: true, translated: text };
    }
  }

  async estimateCost(
    category: string,
    title: string,
    description: string,
  ): Promise<{ min: number; max: number; note: string } | null> {
    const prompt = `És um perito em manutenção de condomínios em Portugal. Estima o custo de reparação desta ocorrência.

CATEGORIA: ${category}
TÍTULO: "${title}"
DESCRIÇÃO: "${description}"

Dá uma estimativa realista em euros para o mercado português. Se não for possível estimar, devolve min e max a 0.

FORMATO (JSON):
{"min": 500, "max": 2000, "note": "breve nota sobre fatores que afetam o custo"}

Responde APENAS com o JSON, sem markdown.`;
    try {
      const parsed = JSON.parse(cleanJson(await this.chat(prompt, { json: true })));
      if (parsed && typeof parsed.min === 'number' && (parsed.min || parsed.max)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  async analyzeEmpresaReply(
    replyText: string,
    issueTitle: string,
  ): Promise<{
    classification: 'compromisso' | 'pedido_info' | 'resposta_vaga' | 'orcamento' | 'recusa' | 'outro';
    summary: string;
    suggestedStatus: 'sent_to_empresa' | 'waiting' | 'in_progress' | 'resolved';
    recommendation: string;
  }> {
    const prompt = `Analisa esta resposta de uma empresa de gestão de condomínio a uma ocorrência reportada.

OCORRÊNCIA: "${issueTitle}"
RESPOSTA DA EMPRESA: "${replyText}"

Classifica a resposta e recomenda o próximo passo.

FORMATO (JSON):
{
  "classification": "compromisso" (vão resolver com data/prazo) | "pedido_info" (pedem mais informação) | "resposta_vaga" (resposta sem compromisso concreto) | "orcamento" (enviaram orçamento) | "recusa" (recusam resolver) | "outro",
  "summary": "resumo de 1 frase da resposta",
  "suggestedStatus": "waiting" (à espera de ação) | "in_progress" (em resolução) | "resolved" (resolvido),
  "recommendation": "recomendação curta para o representante sobre o que fazer a seguir"
}

Responde APENAS com o JSON, sem markdown.`;
    return JSON.parse(cleanJson(await this.chat(prompt, { json: true })));
  }

  async detectPatterns(
    category: string,
    issues: Array<{ title: string; createdAt: string; status: string }>,
  ): Promise<{ hasPattern: boolean; insight: string; recommendation: string }> {
    const list = issues
      .map((i) => `- "${i.title}" (${i.status}, ${i.createdAt})`)
      .join('\n');
    const prompt = `Analisa este histórico de ocorrências da categoria "${category}" num prédio e deteta se há um padrão preocupante (problema recorrente, agravamento, problema estrutural subjacente).

OCORRÊNCIAS:
${list}

FORMATO (JSON):
{"hasPattern": true/false, "insight": "descrição do padrão detetado (ou vazio)", "recommendation": "recomendação de ação (ou vazio)"}

Só marca hasPattern=true se houver realmente um padrão acionável (ex: 3+ ocorrências semelhantes em poucos meses).

Responde APENAS com o JSON, sem markdown.`;
    try {
      return JSON.parse(cleanJson(await this.chat(prompt, { json: true })));
    } catch {
      return { hasPattern: false, insight: '', recommendation: '' };
    }
  }

  async extractFromPdf(
    base64: string,
    mimeType: string,
  ): Promise<{
    docType: string;
    summary: string;
    dates: string[];
    amounts: string[];
    decisions: string[];
    actionItems: string[];
  }> {
    // Documents (PDF/image) — Gemini (DeepSeek has no vision support).
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent([
      { inlineData: { mimeType, data: base64 } },
      `Analisa este documento de condomínio e extrai informação estruturada.

Determina o tipo: "ata" (ata de assembleia), "orcamento", "regulamento", "seguro", "fatura", ou "outro".

FORMATO (JSON):
{
  "docType": "ata|orcamento|regulamento|seguro|fatura|outro",
  "summary": "resumo de 1-2 frases",
  "dates": ["datas relevantes encontradas"],
  "amounts": ["valores em euros encontrados"],
  "decisions": ["decisões tomadas, se for ata"],
  "actionItems": ["ações a tomar, se houver"]
}

Responde APENAS com o JSON, sem markdown.`,
    ]);
    try {
      return JSON.parse(cleanJson(result.response.text().trim()));
    } catch {
      return { docType: 'outro', summary: '', dates: [], amounts: [], decisions: [], actionItems: [] };
    }
  }

  async compareQuotes(
    quotes: Array<{ filename: string; base64: string; mimeType: string }>,
  ): Promise<{
    comparison: Array<{
      filename: string;
      provider: string;
      total: string;
      timeline: string;
      warranty: string;
      scope: string;
    }>;
    recommendation: string;
  }> {
    // Quotes (PDF) — Gemini (DeepSeek has no vision support).
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const parts: any[] = [];
    quotes.forEach((q, i) => {
      parts.push({ inlineData: { mimeType: q.mimeType, data: q.base64 } });
      parts.push(`(Orçamento ${i + 1}: ${q.filename})`);
    });
    parts.push(`Compara estes ${quotes.length} orçamentos de reparação para condomínio.

FORMATO (JSON):
{
  "comparison": [
    {"filename": "...", "provider": "nome da empresa", "total": "valor total €", "timeline": "prazo", "warranty": "garantia", "scope": "âmbito resumido"}
  ],
  "recommendation": "recomendação objetiva sobre qual escolher e porquê, mencionando trade-offs"
}

Responde APENAS com o JSON, sem markdown.`);

    const result = await model.generateContent(parts);
    return JSON.parse(cleanJson(result.response.text().trim()));
  }

  private getToneInstruction(followupNumber: number): string {
    if (followupNumber === 0) {
      return 'Cordial e profissional. Primeiro contacto a reportar o problema e solicitar resolução.';
    }
    if (followupNumber === 1) {
      return 'Firme mas educado. Referir que já foi contactado anteriormente sem resposta satisfatória.';
    }
    if (followupNumber === 2) {
      return 'Assertivo. Expressar insatisfação com a falta de resposta e solicitar resolução urgente.';
    }
    return 'Muito firme. Referir que se trata do contacto nº ' +
      (followupNumber + 1) +
      ' sem resolução. Mencionar que o condomínio poderá considerar outras vias caso não haja resposta.';
  }
}
