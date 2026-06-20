import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import { startCheckout } from '@/lib/billing';
import TalkToVera from '@/components/TalkToVera';

interface DashboardData {
  buildings: Array<{
    id: string;
    address: string;
    name: string | null;
    empresaName: string;
    issueCount: number;
    openCount: number;
  }>;
  metrics: {
    totalIssues: number;
    openIssues: number;
    resolvedIssues: number;
    pendingDrafts: number;
    emailsOpened: number;
    pendingMembers: number;
    buildingCount: number;
  } | null;
  recentIssues: Array<{
    id: string;
    title: string;
    urgency: string;
    status: string;
    buildingName: string;
    buildingId: string;
    createdAt: string;
  }>;
  recentEmails: Array<{
    id: string;
    subject: string;
    status: string;
    sentTo: string;
    issueId: string;
    createdAt: string;
    openedAt: string | null;
  }>;
}

const statusLabels: Record<string, string> = {
  reported: 'Reportado',
  sent_to_empresa: 'Enviado',
  waiting: 'Em Espera',
  in_progress: 'Em Resolução',
  resolved: 'Resolvido',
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

function timeAgo(date: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000,
  );
  if (seconds < 60) return 'agora';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  return `há ${days}d`;
}

export default function Dashboard() {
  const { isLoaded } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    api
      .get('/buildings/dashboard')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isLoaded]);

  // Resume a plan chosen on the landing page, once a building exists (avoids
  // racing the no-building → /onboarding redirect).
  useEffect(() => {
    if (!data || data.buildings.length === 0) return;
    const plan = localStorage.getItem('vera_pending_plan');
    if (!plan) return;
    localStorage.removeItem('vera_pending_plan');
    startCheckout(plan).catch(() => {});
  }, [data]);

  if (loading) {
    return <div className="text-muted-foreground">A carregar...</div>;
  }

  if (!data || data.buildings.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  const { metrics, recentIssues, recentEmails, buildings } = data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            {metrics!.buildingCount} prédio{metrics!.buildingCount > 1 ? 's' : ''} sob vigilância
          </p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Link to={buildings.length === 1 ? `/buildings/${buildings[0].id}/issues/new` : `/buildings/${buildings[0].id}/issues/new`}>
          <Button>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            Nova ocorrência
          </Button>
        </Link>
        {buildings.length === 1 && (
          <Link to={`/buildings/${buildings[0].id}`}>
            <Button variant="outline">Ver prédio</Button>
          </Link>
        )}
        <Link to="/buildings/new">
          <Button variant="outline">Adicionar prédio</Button>
        </Link>
        <Link to="/join">
          <Button variant="outline">Juntar-se a um prédio</Button>
        </Link>
      </div>

      {/* Talk to Vera on WhatsApp */}
      <TalkToVera />

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ocorrências em aberto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-terracotta-600">
              {metrics!.openIssues}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              de {metrics!.totalIssues} total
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
            <p className="text-3xl font-bold text-sage-500">
              {metrics!.resolvedIssues}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {metrics!.totalIssues > 0
                ? `${Math.round((metrics!.resolvedIssues / metrics!.totalIssues) * 100)}% taxa de resolução`
                : 'sem ocorrências'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Rascunhos por enviar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-amber-500">
              {metrics!.pendingDrafts}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              emails prontos a rever
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Emails abertos pela empresa
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-terracotta-500">
              {metrics!.emailsOpened}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              confirmação de leitura
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent issues */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Últimas ocorrências</h2>
          </div>
          {recentIssues.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Sem ocorrências registadas.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {recentIssues.map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="flex items-center justify-between rounded-lg border bg-card p-3.5 transition-all hover:shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{issue.title}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${urgencyColors[issue.urgency]}`}
                      >
                        {urgencyLabels[issue.urgency]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {issue.buildingName} · {statusLabels[issue.status]} · {timeAgo(issue.createdAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar: buildings + emails */}
        <div className="space-y-6">
          {/* Buildings */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Prédios</h2>
            {buildings.map((building) => (
              <Link
                key={building.id}
                to={`/buildings/${building.id}`}
                className="block rounded-lg border bg-card p-3.5 transition-all hover:shadow-sm"
              >
                <p className="font-medium">
                  {building.name || building.address}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {building.empresaName}
                </p>
                <div className="mt-2 flex gap-2">
                  {building.openCount > 0 && (
                    <Badge variant="secondary" className="bg-terracotta-50 text-terracotta-700">
                      {building.openCount} em aberto
                    </Badge>
                  )}
                  {building.issueCount > 0 && building.openCount === 0 && (
                    <Badge variant="secondary" className="bg-sage-50 text-sage-500">
                      Tudo resolvido
                    </Badge>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {/* Recent emails */}
          {recentEmails.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Últimos emails</h2>
              {recentEmails.map((email) => (
                <Link
                  key={email.id}
                  to={`/issues/${email.issueId}`}
                  className="block rounded-lg border bg-card p-3.5 transition-all hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium">
                      {email.subject}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${emailStatusColors[email.status]}`}
                    >
                      {emailStatusLabels[email.status]}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {email.sentTo} · {timeAgo(email.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {/* Pending members alert */}
          {metrics!.pendingMembers > 0 && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="py-3">
                <p className="text-sm font-medium text-amber-700">
                  {metrics!.pendingMembers} pedido{metrics!.pendingMembers > 1 ? 's' : ''} de adesão pendente{metrics!.pendingMembers > 1 ? 's' : ''}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
