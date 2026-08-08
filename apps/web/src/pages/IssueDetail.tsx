import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import DOMPurify from 'dompurify';

interface Email {
  id: string;
  subject: string;
  bodyHtml: string;
  sentTo: string;
  status: string;
  isFollowup: boolean;
  followupNumber: number;
  openedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

interface Issue {
  id: string;
  buildingId: string;
  title: string;
  description: string;
  location: string | null;
  urgency: string;
  status: string;
  photoUrls: string[];
  followupCount: number;
  createdAt: string;
  originalLanguage: string | null;
  originalText: string | null;
  costEstimate: { min: number; max: number; note: string } | null;
  patternInsight: string | null;
}

const statusLabels: Record<string, string> = {
  reported: 'Reportado',
  sent_to_empresa: 'Enviado à Empresa',
  waiting: 'Em Espera',
  in_progress: 'Em Resolução',
  resolved: 'Resolvido',
};

const emailStatusLabels: Record<string, string> = {
  draft: 'Rascunho',
  sent: 'Enviado',
  delivered: 'Entregue',
  opened: 'Aberto',
  bounced: 'Rejeitado',
};

const emailStatusColors: Record<string, string> = {
  draft: 'bg-stone-100 text-stone-600',
  sent: 'bg-slate-50 text-slate-500',
  delivered: 'bg-sage-50 text-sage-500',
  opened: 'bg-terracotta-100 text-terracotta-700',
  bounced: 'bg-clay-50 text-clay-500',
};

const urgencyLabels: Record<string, string> = {
  critical: 'Crítica',
  normal: 'Normal',
  low: 'Baixa',
};

const urgencyColors: Record<string, string> = {
  critical: 'bg-clay-50 text-clay-500',
  normal: 'bg-amber-50 text-amber-500',
  low: 'bg-sage-50 text-sage-500',
};

function htmlToPlainText(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = DOMPurify.sanitize(html);
  return div.innerText;
}

function plainTextToHtml(text: string): string {
  return text
    .split('\n\n')
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('');
}

interface Comment {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export default function IssueDetail() {
  const { id } = useParams<{ id: string }>();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [emails, setEmails] = useState<Email[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafting, setDrafting] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [analyzingReply, setAnalyzingReply] = useState(false);
  const [replyAnalysis, setReplyAnalysis] = useState<{
    classification: string;
    summary: string;
    recommendation: string;
  } | null>(null);

  const fetchData = async () => {
    if (!id) return;
    try {
      const [issueRes, emailsRes, commentsRes] = await Promise.all([
        api.get(`/issues/${id}`),
        api.get(`/issues/${id}/emails`),
        api.get(`/issues/${id}/comments`),
      ]);
      setIssue(issueRes.data);
      setEmails(emailsRes.data);
      setComments(commentsRes.data);
    } catch {
      toast.error('Erro ao carregar ocorrência');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleDraftEmail = async () => {
    setDrafting(true);
    try {
      const res = await api.post(`/issues/${id}/emails/draft`);
      toast.success('Rascunho gerado com sucesso!');
      await fetchData();
      startEditing(res.data);
    } catch {
      toast.error('Erro ao gerar email');
    } finally {
      setDrafting(false);
    }
  };

  const startEditing = (email: Email) => {
    setEditingId(email.id);
    setEditSubject(email.subject);
    setEditBody(htmlToPlainText(email.bodyHtml));
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditSubject('');
    setEditBody('');
  };

  const handleSaveDraft = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      await api.patch(`/emails/${editingId}`, {
        subject: editSubject,
        bodyHtml: plainTextToHtml(editBody),
      });
      toast.success('Rascunho guardado');
      cancelEditing();
      await fetchData();
    } catch {
      toast.error('Erro ao guardar rascunho');
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmail = async (emailId: string) => {
    setSendingId(emailId);
    try {
      await api.post(`/emails/${emailId}/send`);
      toast.success('Email enviado!');
      cancelEditing();
      await fetchData();
    } catch {
      toast.error('Erro ao enviar email — verifique a chave Resend');
    } finally {
      setSendingId(null);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      await api.post(`/issues/${id}/comments`, { content: newComment });
      setNewComment('');
      toast.success('Comentário adicionado');
      await fetchData();
    } catch {
      toast.error('Erro ao adicionar comentário');
    } finally {
      setPostingComment(false);
    }
  };

  const handleAnalyzeReply = async () => {
    if (!replyText.trim()) return;
    setAnalyzingReply(true);
    try {
      const res = await api.post(`/issues/${id}/empresa-reply`, { replyText });
      setReplyAnalysis(res.data.analysis);
      setReplyText('');
      toast.success('Resposta analisada pela Vera');
      await fetchData();
    } catch {
      toast.error('Erro ao analisar resposta');
    } finally {
      setAnalyzingReply(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdatingStatus(true);
    try {
      await api.patch(`/issues/${id}/status`, { status: newStatus });
      toast.success('Estado atualizado');
      await fetchData();
    } catch {
      toast.error('Erro ao atualizar estado');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading || !issue) {
    return <div className="text-muted-foreground">A carregar...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to={`/buildings/${issue.buildingId}`}
        className="text-sm text-muted-foreground hover:underline"
      >
        &larr; Voltar ao prédio
      </Link>

      <div className="space-y-2">
        <div className="flex items-start justify-between">
          <h2 className="text-2xl font-bold">{issue.title}</h2>
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${urgencyColors[issue.urgency]}`}
          >
            {urgencyLabels[issue.urgency]}
          </span>
        </div>
        <p className="text-muted-foreground">{issue.description}</p>
        {issue.photoUrls && issue.photoUrls.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {issue.photoUrls.map((url, i) => (
              <a
                key={i}
                href={`${import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000'}${url}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={`${import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000'}${url}`}
                  alt={`Foto ${i + 1}`}
                  className="h-24 w-24 rounded-md border object-cover transition-opacity hover:opacity-80"
                />
              </a>
            ))}
          </div>
        )}
        {issue.location && (
          <p className="text-sm text-muted-foreground">
            Localização: {issue.location}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Reportado em{' '}
          {new Date(issue.createdAt).toLocaleDateString('pt-PT', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </p>

        {issue.originalLanguage && issue.originalText && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="font-medium text-slate-700">
              Reportado em {issue.originalLanguage.toUpperCase()} · traduzido pela Vera
            </p>
            <p className="mt-1 italic text-slate-600">"{issue.originalText}"</p>
          </div>
        )}

        {issue.costEstimate && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
            <p className="font-medium text-amber-800">
              Estimativa de custo: € {issue.costEstimate.min} – € {issue.costEstimate.max}
            </p>
            <p className="mt-1 text-xs text-amber-700">{issue.costEstimate.note}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Estimativa da Vera, apenas indicativa.
            </p>
          </div>
        )}

        {issue.patternInsight && (
          <div className="rounded-lg border border-clay-200 bg-clay-50 p-3 text-sm">
            <p className="font-medium text-clay-700">Padrão detetado pela Vera</p>
            <p className="mt-1 text-clay-600">{issue.patternInsight}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">Estado:</span>
        <select
          className="rounded-md border px-3 py-1.5 text-sm"
          value={issue.status}
          onChange={(e) => handleStatusUpdate(e.target.value)}
          disabled={updatingStatus}
        >
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          onClick={async () => {
            try {
              const res = await api.get(`/issues/${id}/insurance-claim`, { responseType: 'blob' });
              const url = window.URL.createObjectURL(new Blob([res.data]));
              const a = document.createElement('a');
              a.href = url;
              a.download = 'participacao-sinistro.pdf';
              a.click();
              window.URL.revokeObjectURL(url);
            } catch {
              toast.error('Erro ao gerar participação de sinistro');
            }
          }}
          className="ml-auto text-sm text-primary hover:underline"
        >
          Gerar participação de sinistro (PDF)
        </button>
      </div>

      <hr />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Comunicações com a empresa
          </h3>
          <Button onClick={handleDraftEmail} disabled={drafting}>
            {drafting ? 'A gerar com IA...' : 'Gerar email com IA'}
          </Button>
        </div>

        {emails.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center">
            <p className="text-muted-foreground">
              Ainda não foi enviado nenhum email sobre esta ocorrência.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Clique em "Gerar email com IA" para criar o primeiro rascunho.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {emails.map((email) => (
              <div key={email.id} className="rounded-lg border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    {editingId === email.id ? (
                      <input
                        type="text"
                        className="w-full rounded-md border px-2 py-1 font-medium"
                        value={editSubject}
                        onChange={(e) => setEditSubject(e.target.value)}
                      />
                    ) : (
                      <p className="font-medium">{email.subject}</p>
                    )}
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Para: {email.sentTo}
                      {email.isFollowup &&
                        ` · Follow-up #${email.followupNumber}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${emailStatusColors[email.status]}`}
                  >
                    {emailStatusLabels[email.status]}
                  </span>
                </div>

                {editingId === email.id ? (
                  <textarea
                    className="mt-3 w-full rounded-md border p-3 text-sm"
                    rows={12}
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                  />
                ) : (
                  <div
                    className="email-preview mt-3 rounded-lg border border-stone-200 bg-white p-4 text-sm text-stone-800"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(email.bodyHtml) }}
                  />
                )}

                <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
                  <span>
                    {new Date(email.createdAt).toLocaleString('pt-PT')}
                  </span>
                  <div className="flex items-center gap-3">
                    {email.deliveredAt && (
                      <span>
                        Entregue:{' '}
                        {new Date(email.deliveredAt).toLocaleString('pt-PT')}
                      </span>
                    )}
                    {email.openedAt && (
                      <span className="font-medium text-purple-600">
                        Aberto:{' '}
                        {new Date(email.openedAt).toLocaleString('pt-PT')}
                      </span>
                    )}
                  </div>
                </div>

                {email.status === 'draft' && (
                  <div className="mt-3 flex justify-end gap-2">
                    {editingId === email.id ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={cancelEditing}
                        >
                          Cancelar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleSaveDraft}
                          disabled={saving}
                        >
                          {saving ? 'A guardar...' : 'Guardar'}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSendEmail(email.id)}
                          disabled={sendingId === email.id}
                        >
                          {sendingId === email.id
                            ? 'A enviar...'
                            : 'Enviar'}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEditing(email)}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSendEmail(email.id)}
                          disabled={sendingId === email.id}
                        >
                          {sendingId === email.id
                            ? 'A enviar...'
                            : 'Enviar'}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <hr />

      {/* Empresa reply analysis */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Resposta da empresa</h3>
        <p className="text-sm text-muted-foreground">
          Cole aqui a resposta da empresa (email, WhatsApp, telefone). A Vera analisa e atualiza o estado.
        </p>
        <textarea
          className="w-full rounded-md border px-3 py-2 text-sm"
          rows={3}
          placeholder="Cole ou escreva a resposta da empresa de gestão..."
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
        />
        <Button
          size="sm"
          onClick={handleAnalyzeReply}
          disabled={analyzingReply || !replyText.trim()}
        >
          {analyzingReply ? 'A analisar...' : 'Analisar com a Vera'}
        </Button>

        {replyAnalysis && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="font-medium text-slate-800">
              Análise da Vera: {replyAnalysis.classification.replace(/_/g, ' ')}
            </p>
            <p className="mt-1 text-slate-600">{replyAnalysis.summary}</p>
            <p className="mt-2 text-slate-700">
              <span className="font-medium">Recomendação:</span> {replyAnalysis.recommendation}
            </p>
          </div>
        )}
      </div>

      <hr />

      {/* Comments */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">
          Comentários ({comments.length})
        </h3>

        <div className="flex gap-3">
          <textarea
            className="flex-1 rounded-md border px-3 py-2 text-sm"
            rows={2}
            placeholder="Adicionar um comentário..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.metaKey) handlePostComment();
            }}
          />
          <Button
            size="sm"
            onClick={handlePostComment}
            disabled={postingComment || !newComment.trim()}
            className="self-end"
          >
            {postingComment ? '...' : 'Enviar'}
          </Button>
        </div>

        {comments.length > 0 && (
          <div className="space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="rounded-lg border bg-card p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{c.authorName}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(c.createdAt).toLocaleString('pt-PT')}
                  </span>
                </div>
                <p className="mt-1.5 text-sm whitespace-pre-wrap">{c.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
