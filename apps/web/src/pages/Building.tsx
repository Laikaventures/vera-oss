import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import api from '@/lib/api';
import TalkToVera from '@/components/TalkToVera';

interface DocItem {
  id: string;
  filename: string;
  url: string;
  docType: string;
  extractedData: {
    summary?: string;
    dates?: string[];
    amounts?: string[];
    decisions?: string[];
    actionItems?: string[];
  } | null;
  createdAt: string;
}

interface Deadline {
  id: string;
  title: string;
  description: string | null;
  nextDue: string;
  frequencyMonths: number;
}

const deadlineSuggestions = [
  { title: 'Inspeção periódica do elevador', frequencyMonths: 24 },
  { title: 'Manutenção de extintores', frequencyMonths: 12 },
  { title: 'Renovação do seguro do condomínio', frequencyMonths: 12 },
  { title: 'Inspeção da instalação de gás', frequencyMonths: 24 },
  { title: 'Assembleia anual de condóminos', frequencyMonths: 12 },
];

async function downloadPdf(path: string, filename: string) {
  const res = await api.get(path, { responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

const docTypeLabels: Record<string, string> = {
  ata: 'Ata', orcamento: 'Orçamento', regulamento: 'Regulamento',
  seguro: 'Seguro', fatura: 'Fatura', outro: 'Outro',
};

interface Issue {
  id: string;
  title: string;
  description: string;
  urgency: string;
  status: string;
  createdAt: string;
}

interface BuildingData {
  id: string;
  address: string;
  name: string | null;
  empresaName: string;
  empresaEmail: string;
  inviteCode: string;
  planActive: boolean;
  viewerIsRepresentante: boolean;
}

interface Member {
  id: string;
  name: string | null;
  email: string | null;
  fracao: string | null;
  role: string;
  status: string;
  ownershipType: string | null;
}

interface Stats {
  total: number;
  open: number;
  resolved: number;
  byUrgency: { critical: number; normal: number; low: number };
  byStatus: Record<string, number>;
  avgResponseDays: number | null;
}

interface EmpresaScore {
  score: number | null;
  total: number;
  resolved: number;
  resolutionRate: number | null;
  responseRate: number | null;
  avgResolutionDays: number | null;
  ignored: number;
}

const statusLabels: Record<string, string> = {
  reported: 'Reportado',
  sent_to_empresa: 'Enviado à Empresa',
  waiting: 'Em Espera',
  in_progress: 'Em Resolução',
  resolved: 'Resolvido',
};

const urgencyColors: Record<string, string> = {
  critical: 'bg-clay-50 text-clay-500',
  normal: 'bg-amber-50 text-amber-500',
  low: 'bg-sage-50 text-sage-500',
};

const statusColumns = [
  'reported',
  'sent_to_empresa',
  'waiting',
  'in_progress',
  'resolved',
];

export default function Building() {
  const { id } = useParams<{ id: string }>();
  const [building, setBuilding] = useState<BuildingData | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [empresaScore, setEmpresaScore] = useState<EmpresaScore | null>(null);
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const docInputRef = useRef<HTMLInputElement>(null);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [newDeadline, setNewDeadline] = useState({ title: '', nextDue: '', frequencyMonths: 12 });
  const quotesInputRef = useRef<HTMLInputElement>(null);
  const [comparingQuotes, setComparingQuotes] = useState(false);
  const [quoteComparison, setQuoteComparison] = useState<{
    comparison: Array<{ filename: string; provider: string; total: string; timeline: string; warranty: string; scope: string }>;
    recommendation: string;
  } | null>(null);
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [notifying, setNotifying] = useState(false);

  const handleNotifyRep = async () => {
    setNotifying(true);
    try {
      const res = await api.post(`/buildings/${id}/notify-representante`, {});
      toast.success(
        res.data?.sent
          ? 'O representante foi avisado por email.'
          : 'Não foi possível avisar automaticamente. Fala diretamente com o representante.',
      );
    } catch {
      toast.error('Erro ao avisar o representante');
    } finally {
      setNotifying(false);
    }
  };

  const fetchData = async () => {
    if (!id) return;
    try {
      const [buildingRes, issuesRes, membersRes, statsRes, scoreRes] = await Promise.all([
        api.get(`/buildings/${id}`),
        api.get(`/buildings/${id}/issues`),
        api.get(`/buildings/${id}/members`),
        api.get(`/buildings/${id}/issues/stats`),
        api.get(`/buildings/${id}/empresa-score`),
      ]);
      setBuilding(buildingRes.data);
      setIssues(issuesRes.data);
      setMembers(membersRes.data);
      setStats(statsRes.data);
      setEmpresaScore(scoreRes.data);
      try {
        const docsRes = await api.get(`/buildings/${id}/documents`);
        setDocs(docsRes.data);
      } catch {}
      try {
        const dlRes = await api.get(`/buildings/${id}/deadlines`);
        setDeadlines(dlRes.data);
      } catch {}
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados do prédio');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleApprove = async (memberId: string) => {
    try {
      await api.patch(`/members/${memberId}/approve`);
      toast.success('Membro aprovado');
      fetchData();
    } catch {
      toast.error('Erro ao aprovar membro');
    }
  };

  const handleReject = async (memberId: string) => {
    try {
      await api.patch(`/members/${memberId}/reject`);
      toast.success('Membro rejeitado');
      fetchData();
    } catch {
      toast.error('Erro ao rejeitar membro');
    }
  };

  const handlePromote = async (memberId: string) => {
    try {
      await api.patch(`/members/${memberId}/promote`);
      toast.success('Membro promovido a representante');
      fetchData();
    } catch {
      toast.error('Erro ao promover membro');
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('documents', f));
      await api.post(`/buildings/${id}/documents`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Documento adicionado. A Vera está a analisar.');
      const docsRes = await api.get(`/buildings/${id}/documents`);
      setDocs(docsRes.data);
    } catch {
      toast.error('Erro ao carregar documento');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleAddDeadline = async () => {
    if (!newDeadline.title || !newDeadline.nextDue) return;
    try {
      await api.post(`/buildings/${id}/deadlines`, newDeadline);
      toast.success('Prazo adicionado');
      setNewDeadline({ title: '', nextDue: '', frequencyMonths: 12 });
      const dlRes = await api.get(`/buildings/${id}/deadlines`);
      setDeadlines(dlRes.data);
    } catch {
      toast.error('Erro ao adicionar prazo');
    }
  };

  const handleDeleteDeadline = async (deadlineId: string) => {
    try {
      await api.delete(`/deadlines/${deadlineId}`);
      setDeadlines((prev) => prev.filter((d) => d.id !== deadlineId));
    } catch {
      toast.error('Erro ao eliminar prazo');
    }
  };

  const handleCompareQuotes = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length < 2) {
      toast.error('Selecione pelo menos 2 orçamentos para comparar');
      return;
    }
    setComparingQuotes(true);
    setQuoteComparison(null);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('quotes', f));
      const res = await api.post('/documents/compare-quotes', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setQuoteComparison(res.data);
    } catch {
      toast.error('Erro ao comparar orçamentos');
    } finally {
      setComparingQuotes(false);
    }
  };

  const handleAssembleiaReport = async () => {
    setGeneratingReport(true);
    try {
      await downloadPdf(`/buildings/${id}/assembleia-report`, 'relatorio-assembleia.pdf');
    } catch {
      toast.error('Erro ao gerar relatório');
    } finally {
      setGeneratingReport(false);
    }
  };

  const copyInviteLink = () => {
    if (!building) return;
    const link = `${window.location.origin}/join?code=${building.inviteCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Link de convite copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading || !building) {
    return <div className="text-muted-foreground">A carregar...</div>;
  }

  // Building-wide blackout: the representante's plan/trial has lapsed.
  if (building.planActive === false) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h2 className="text-2xl font-bold">O plano deste prédio expirou</h2>
        {building.viewerIsRepresentante ? (
          <>
            <p className="mt-2 text-muted-foreground">
              Escolhe um plano para reactivar {building.name || building.address}.
            </p>
            <Link to="/subscribe" className="mt-6 inline-block">
              <Button size="lg">Escolher um plano</Button>
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-muted-foreground">
              O representante precisa de renovar o plano para o prédio voltar a
              estar ativo.
            </p>
            <Button
              size="lg"
              className="mt-6"
              onClick={handleNotifyRep}
              disabled={notifying}
            >
              {notifying ? 'A avisar…' : 'Avisar o representante'}
            </Button>
          </>
        )}
      </div>
    );
  }

  const issuesByStatus = (status: string) =>
    issues.filter((i) => i.status === status);

  const pendingMembers = members.filter((m) => m.status === 'pending');
  const approvedMembers = members.filter((m) => m.status === 'approved');

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold md:text-2xl">
              {building.name || building.address}
            </h2>
            <p className="truncate text-sm text-muted-foreground">
              {building.empresaName}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link to={`/buildings/${id}/settings`}>
              <Button variant="outline" size="sm">Definições</Button>
            </Link>
            <Link to={`/buildings/${id}/issues/new`}>
              <Button size="sm">Reportar</Button>
            </Link>
          </div>
        </div>
      </div>

      <TalkToVera />

      <Tabs defaultValue="issues">
        <TabsList>
          <TabsTrigger value="issues">
            Ocorrências ({issues.length})
          </TabsTrigger>
          <TabsTrigger value="stats">Estatísticas</TabsTrigger>
          <TabsTrigger value="documents">Documentos</TabsTrigger>
          <TabsTrigger value="deadlines">Prazos</TabsTrigger>
          <TabsTrigger value="members">
            Membros ({approvedMembers.length})
            {pendingMembers.length > 0 && (
              <Badge variant="destructive" className="ml-1.5 h-5 px-1.5">
                {pendingMembers.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="issues" className="mt-4 space-y-4">
          <div className="flex gap-2">
            <Button
              variant={view === 'kanban' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setView('kanban')}
            >
              Kanban
            </Button>
            <Button
              variant={view === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setView('list')}
            >
              Lista
            </Button>
          </div>

          {view === 'kanban' ? (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {statusColumns.map((status) => (
                <div
                  key={status}
                  className="min-w-[200px] flex-1 rounded-lg bg-muted/50 p-3"
                >
                  <h3 className="mb-3 text-sm font-semibold">
                    {statusLabels[status]}{' '}
                    <span className="text-muted-foreground">
                      ({issuesByStatus(status).length})
                    </span>
                  </h3>
                  <div className="space-y-2">
                    {issuesByStatus(status).map((issue) => (
                      <Link
                        key={issue.id}
                        to={`/issues/${issue.id}`}
                        className="block rounded-md border bg-background p-3 transition-colors hover:bg-accent"
                      >
                        <p className="font-medium">{issue.title}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {issue.description}
                        </p>
                        <span
                          className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${urgencyColors[issue.urgency]}`}
                        >
                          {issue.urgency}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border">
              {issues.length === 0 ? (
                <p className="p-4 text-center text-muted-foreground">
                  Sem ocorrências registadas.
                </p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-sm">
                      <th className="p-3">Título</th>
                      <th className="p-3">Urgência</th>
                      <th className="p-3">Estado</th>
                      <th className="p-3">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <tr key={issue.id} className="border-b last:border-0">
                        <td className="p-3">
                          <Link
                            to={`/issues/${issue.id}`}
                            className="hover:underline"
                          >
                            {issue.title}
                          </Link>
                        </td>
                        <td className="p-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${urgencyColors[issue.urgency]}`}
                          >
                            {issue.urgency}
                          </span>
                        </td>
                        <td className="p-3 text-sm">
                          {statusLabels[issue.status]}
                        </td>
                        <td className="p-3 text-sm text-muted-foreground">
                          {new Date(issue.createdAt).toLocaleDateString('pt-PT')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="stats" className="mt-4 space-y-6">
          <div className="flex justify-end">
            <Button onClick={handleAssembleiaReport} disabled={generatingReport}>
              {generatingReport ? 'A gerar...' : 'Descarregar relatório de assembleia (PDF)'}
            </Button>
          </div>
          {empresaScore && empresaScore.score !== null && (
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pontuação da empresa de gestão
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-4">
                  <span
                    className={`text-5xl font-extrabold ${
                      empresaScore.score >= 70
                        ? 'text-sage-500'
                        : empresaScore.score >= 40
                          ? 'text-amber-500'
                          : 'text-clay-500'
                    }`}
                  >
                    {empresaScore.score}
                  </span>
                  <span className="text-muted-foreground">/ 100</span>
                </div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <p className="text-muted-foreground">Taxa de resposta</p>
                    <p className="font-semibold">{empresaScore.responseRate ?? '—'}{empresaScore.responseRate !== null ? '%' : ''}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Taxa de resolução</p>
                    <p className="font-semibold">{empresaScore.resolutionRate ?? '—'}{empresaScore.resolutionRate !== null ? '%' : ''}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tempo médio</p>
                    <p className="font-semibold">{empresaScore.avgResolutionDays !== null ? `${empresaScore.avgResolutionDays}d` : '—'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Ignoradas</p>
                    <p className="font-semibold text-clay-500">{empresaScore.ignored}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Use esta pontuação na assembleia para avaliar a empresa de gestão.
                </p>
              </CardContent>
            </Card>
          )}

          {stats && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total de ocorrências
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{stats.total}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Em aberto
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-orange-600">
                    {stats.open}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Resolvidas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-green-600">
                    {stats.resolved}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Tempo médio de resolução
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">
                    {stats.avgResponseDays !== null
                      ? `${stats.avgResponseDays}d`
                      : '—'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Por urgência
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-red-600">Crítica</span>
                    <span className="font-medium">
                      {stats.byUrgency.critical}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-yellow-600">Normal</span>
                    <span className="font-medium">
                      {stats.byUrgency.normal}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-green-600">Baixa</span>
                    <span className="font-medium">{stats.byUrgency.low}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="documents" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Carregue atas, orçamentos, regulamento ou seguro. A Vera extrai a informação automaticamente.
            </p>
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,image/*"
              multiple
              className="hidden"
              onChange={handleDocUpload}
            />
            <Button
              size="sm"
              onClick={() => docInputRef.current?.click()}
              disabled={uploadingDoc}
            >
              {uploadingDoc ? 'A carregar...' : 'Carregar documento'}
            </Button>
          </div>

          {docs.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
              Sem documentos. Carregue atas e orçamentos para a Vera analisar.
            </div>
          ) : (
            <div className="space-y-3">
              {docs.map((d) => (
                <div key={d.id} className="rounded-lg border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{docTypeLabels[d.docType] || d.docType}</Badge>
                      <a
                        href={`${import.meta.env.VITE_API_URL?.replace('/api/v1', '') || ''}${d.url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium hover:underline"
                      >
                        {d.filename}
                      </a>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(d.createdAt).toLocaleDateString('pt-PT')}
                    </span>
                  </div>
                  {d.extractedData?.summary && (
                    <div className="mt-2 rounded-md bg-muted/50 p-3 text-sm">
                      <p className="text-muted-foreground">{d.extractedData.summary}</p>
                      {d.extractedData.amounts && d.extractedData.amounts.length > 0 && (
                        <p className="mt-1 text-xs">
                          <span className="font-medium">Valores:</span> {d.extractedData.amounts.join(', ')}
                        </p>
                      )}
                      {d.extractedData.decisions && d.extractedData.decisions.length > 0 && (
                        <p className="mt-1 text-xs">
                          <span className="font-medium">Decisões:</span> {d.extractedData.decisions.join('; ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Quote comparison */}
          <div className="mt-6 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Comparar orçamentos</p>
                <p className="text-xs text-muted-foreground">
                  Carregue 2 a 4 orçamentos em PDF. A Vera compara preço, prazo e garantia.
                </p>
              </div>
              <input
                ref={quotesInputRef}
                type="file"
                accept=".pdf"
                multiple
                className="hidden"
                onChange={handleCompareQuotes}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => quotesInputRef.current?.click()}
                disabled={comparingQuotes}
              >
                {comparingQuotes ? 'A comparar...' : 'Comparar orçamentos'}
              </Button>
            </div>

            {quoteComparison && (
              <div className="mt-4 space-y-3">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="p-2">Empresa</th>
                        <th className="p-2">Total</th>
                        <th className="p-2">Prazo</th>
                        <th className="p-2">Garantia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quoteComparison.comparison.map((q, i) => (
                        <tr key={i} className="border-b last:border-0">
                          <td className="p-2 font-medium">{q.provider}</td>
                          <td className="p-2">{q.total}</td>
                          <td className="p-2">{q.timeline}</td>
                          <td className="p-2">{q.warranty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="rounded-md bg-terracotta-50 p-3 text-sm">
                  <p className="font-medium text-terracotta-800">Recomendação da Vera</p>
                  <p className="mt-1 text-terracotta-700">{quoteComparison.recommendation}</p>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="deadlines" className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            A Vera avisa o representante 30 dias antes de cada prazo legal (inspeções, seguros, manutenções).
          </p>

          <div className="rounded-lg border p-4">
            <p className="mb-3 text-sm font-medium">Adicionar prazo</p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[200px] flex-1">
                <label className="mb-1 block text-xs text-muted-foreground">Título</label>
                <input
                  list="deadline-suggestions"
                  className="w-full rounded-md border px-3 py-2 text-sm"
                  value={newDeadline.title}
                  onChange={(e) => {
                    const sug = deadlineSuggestions.find((s) => s.title === e.target.value);
                    setNewDeadline({
                      ...newDeadline,
                      title: e.target.value,
                      frequencyMonths: sug?.frequencyMonths || newDeadline.frequencyMonths,
                    });
                  }}
                  placeholder="Inspeção do elevador..."
                />
                <datalist id="deadline-suggestions">
                  {deadlineSuggestions.map((s) => (
                    <option key={s.title} value={s.title} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Próxima data</label>
                <input
                  type="date"
                  className="rounded-md border px-3 py-2 text-sm"
                  value={newDeadline.nextDue}
                  onChange={(e) => setNewDeadline({ ...newDeadline, nextDue: e.target.value })}
                />
              </div>
              <Button size="sm" onClick={handleAddDeadline}>Adicionar</Button>
            </div>
          </div>

          {deadlines.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
              Sem prazos registados.
            </div>
          ) : (
            <div className="space-y-2">
              {deadlines.map((d) => {
                const daysLeft = Math.ceil(
                  (new Date(d.nextDue).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
                );
                return (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border bg-card p-3.5">
                    <div>
                      <p className="font-medium">{d.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(d.nextDue).toLocaleDateString('pt-PT')} ·{' '}
                        <span className={daysLeft < 0 ? 'text-clay-500 font-medium' : daysLeft < 30 ? 'text-amber-500' : ''}>
                          {daysLeft < 0 ? `${Math.abs(daysLeft)} dias em atraso` : `${daysLeft} dias`}
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteDeadline(d.id)}
                      className="text-sm text-muted-foreground hover:text-clay-500"
                    >
                      Remover
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="members" className="mt-4 space-y-6">
          {building.viewerIsRepresentante && (
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={copyInviteLink}>
                {copied ? 'Copiado!' : 'Copiar link de convite'}
              </Button>
              <span className="text-sm text-muted-foreground">
                Código: {building.inviteCode}
              </span>
            </div>
          )}

          {pendingMembers.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground">
                Pedidos pendentes ({pendingMembers.length})
              </h3>
              {pendingMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">
                      {member.name || 'Sem nome'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {member.fracao && `${member.fracao} · `}
                      {member.ownershipType === 'proprietario'
                        ? 'Proprietário'
                        : member.ownershipType === 'inquilino'
                          ? 'Inquilino'
                          : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleApprove(member.id)}
                    >
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReject(member.id)}
                    >
                      Rejeitar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Membros ({approvedMembers.length})
            </h3>
            {approvedMembers.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">
                      {member.name || 'Sem nome'}
                    </p>
                    <Badge
                      variant={
                        member.role === 'representante'
                          ? 'default'
                          : 'secondary'
                      }
                    >
                      {member.role === 'representante'
                        ? 'Representante'
                        : 'Condómino'}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {member.fracao && `${member.fracao}`}
                    {member.ownershipType &&
                      ` · ${member.ownershipType === 'proprietario' ? 'Proprietário' : 'Inquilino'}`}
                  </p>
                </div>
                {member.role === 'condomino' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handlePromote(member.id)}
                  >
                    Promover
                  </Button>
                )}
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
