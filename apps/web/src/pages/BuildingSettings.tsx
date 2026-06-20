import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import api from '@/lib/api';

interface EmpresaEmail {
  email: string;
  label: string;
  isDefault: boolean;
}

interface BuildingData {
  id: string;
  address: string;
  name: string | null;
  postalCode: string | null;
  concelho: string | null;
  freguesia: string | null;
  numFracoes: number | null;
  yearBuilt: number | null;
  nif: string | null;
  empresaName: string;
  empresaEmail: string;
  empresaNif: string | null;
  empresaPhone: string | null;
  empresaAddress: string | null;
  empresaWebsite: string | null;
  empresaEmails: EmpresaEmail[];
  notifyAllUpdates: boolean;
  notifyResolvedOnly: boolean;
  notifyOwnIssuesOnly: boolean;
  inviteCode: string;
}

export default function BuildingSettings() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [building, setBuilding] = useState<BuildingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    postalCode: '',
    concelho: '',
    freguesia: '',
    numFracoes: '',
    yearBuilt: '',
    nif: '',
    empresaName: '',
    empresaEmail: '',
    empresaNif: '',
    empresaPhone: '',
    empresaAddress: '',
    empresaWebsite: '',
    empresaEmails: [] as EmpresaEmail[],
    notifyAllUpdates: true,
    notifyResolvedOnly: false,
    notifyOwnIssuesOnly: false,
    autoFollowup: false,
  });

  useEffect(() => {
    if (!id) return;
    api
      .get(`/buildings/${id}`)
      .then((res) => {
        const b = res.data;
        setBuilding(b);
        setForm({
          name: b.name || '',
          address: b.address || '',
          postalCode: b.postalCode || '',
          concelho: b.concelho || '',
          freguesia: b.freguesia || '',
          numFracoes: b.numFracoes?.toString() || '',
          yearBuilt: b.yearBuilt?.toString() || '',
          nif: b.nif || '',
          empresaName: b.empresaName || '',
          empresaEmail: b.empresaEmail || '',
          empresaNif: b.empresaNif || '',
          empresaPhone: b.empresaPhone || '',
          empresaAddress: b.empresaAddress || '',
          empresaWebsite: b.empresaWebsite || '',
          empresaEmails: b.empresaEmails?.length ? b.empresaEmails : [],
          notifyAllUpdates: b.notifyAllUpdates ?? true,
          notifyResolvedOnly: b.notifyResolvedOnly ?? false,
          notifyOwnIssuesOnly: b.notifyOwnIssuesOnly ?? false,
          autoFollowup: b.autoFollowup ?? false,
        });
      })
      .catch(() => toast.error('Erro ao carregar prédio'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch(`/buildings/${id}`, {
        ...form,
        numFracoes: form.numFracoes ? parseInt(form.numFracoes) : null,
        yearBuilt: form.yearBuilt ? parseInt(form.yearBuilt) : null,
      });
      toast.success('Definições guardadas');
    } catch {
      toast.error('Erro ao guardar');
    } finally {
      setSaving(false);
    }
  };

  const addEmpresaEmail = () => {
    setForm({
      ...form,
      empresaEmails: [
        ...form.empresaEmails,
        { email: '', label: '', isDefault: form.empresaEmails.length === 0 },
      ],
    });
  };

  const updateEmpresaEmail = (index: number, field: keyof EmpresaEmail, value: string | boolean) => {
    const updated = [...form.empresaEmails];
    if (field === 'isDefault' && value === true) {
      updated.forEach((e) => (e.isDefault = false));
    }
    (updated[index] as any)[field] = value;
    setForm({ ...form, empresaEmails: updated });
  };

  const removeEmpresaEmail = (index: number) => {
    const updated = form.empresaEmails.filter((_, i) => i !== index);
    if (updated.length > 0 && !updated.some((e) => e.isDefault)) {
      updated[0].isDefault = true;
    }
    setForm({ ...form, empresaEmails: updated });
  };

  const handleRegenerateInvite = async () => {
    try {
      const res = await api.post(`/buildings/${id}/regenerate-invite`);
      setBuilding((prev) => prev ? { ...prev, inviteCode: res.data.inviteCode } : prev);
      toast.success('Código de convite regenerado');
    } catch {
      toast.error('Erro ao regenerar código');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Tem a certeza que quer eliminar este prédio? Esta ação é irreversível.')) return;
    try {
      await api.delete(`/buildings/${id}`);
      toast.success('Prédio eliminado');
      navigate('/dashboard');
    } catch {
      toast.error('Erro ao eliminar prédio');
    }
  };

  if (loading || !building) {
    return <div className="text-muted-foreground">A carregar...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to={`/buildings/${id}`}
        className="text-sm text-muted-foreground hover:underline"
      >
        &larr; Voltar ao prédio
      </Link>

      <h2 className="text-2xl font-bold">Definições do prédio</h2>

      {/* Building info */}
      <Card>
        <CardHeader>
          <CardTitle>Informações do prédio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Nome</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Edifício Aurora"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">NIF do condomínio</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.nif}
                onChange={(e) => setForm({ ...form, nif: e.target.value })}
                placeholder="501 234 567"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Morada</label>
            <input
              type="text"
              className="w-full rounded-md border px-3 py-2"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Código postal</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                placeholder="1000-001"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Concelho</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.concelho}
                onChange={(e) => setForm({ ...form, concelho: e.target.value })}
                placeholder="Lisboa"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Freguesia</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.freguesia}
                onChange={(e) => setForm({ ...form, freguesia: e.target.value })}
                placeholder="Santa Maria Maior"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">N.º de frações</label>
              <input
                type="number"
                className="w-full rounded-md border px-3 py-2"
                value={form.numFracoes}
                onChange={(e) => setForm({ ...form, numFracoes: e.target.value })}
                placeholder="20"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ano de construção</label>
              <input
                type="number"
                className="w-full rounded-md border px-3 py-2"
                value={form.yearBuilt}
                onChange={(e) => setForm({ ...form, yearBuilt: e.target.value })}
                placeholder="1985"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Empresa de gestão */}
      <Card>
        <CardHeader>
          <CardTitle>Empresa de gestão</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Nome da empresa</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.empresaName}
                onChange={(e) => setForm({ ...form, empresaName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">NIF da empresa</label>
              <input
                type="text"
                className="w-full rounded-md border px-3 py-2"
                value={form.empresaNif}
                onChange={(e) => setForm({ ...form, empresaNif: e.target.value })}
                placeholder="509 876 543"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Email principal</label>
            <input
              type="email"
              className="w-full rounded-md border px-3 py-2"
              value={form.empresaEmail}
              onChange={(e) => setForm({ ...form, empresaEmail: e.target.value })}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Email usado por defeito para enviar comunicações.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Telefone</label>
              <input
                type="tel"
                className="w-full rounded-md border px-3 py-2"
                value={form.empresaPhone}
                onChange={(e) => setForm({ ...form, empresaPhone: e.target.value })}
                placeholder="+351 21 000 0000"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Website</label>
              <input
                type="url"
                className="w-full rounded-md border px-3 py-2"
                value={form.empresaWebsite}
                onChange={(e) => setForm({ ...form, empresaWebsite: e.target.value })}
                placeholder="https://empresa.pt"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Morada da empresa</label>
            <input
              type="text"
              className="w-full rounded-md border px-3 py-2"
              value={form.empresaAddress}
              onChange={(e) => setForm({ ...form, empresaAddress: e.target.value })}
            />
          </div>

          <Separator />

          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Emails adicionais</p>
                <p className="text-xs text-muted-foreground">
                  Adicione contactos específicos (reclamações, administrador, etc.)
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={addEmpresaEmail}>
                Adicionar
              </Button>
            </div>
            {form.empresaEmails.length > 0 && (
              <div className="mt-3 space-y-3">
                {form.empresaEmails.map((ee, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
                    <div className="flex-1 space-y-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="email"
                          className="w-full rounded-md border px-3 py-1.5 text-sm"
                          value={ee.email}
                          onChange={(e) => updateEmpresaEmail(i, 'email', e.target.value)}
                          placeholder="admin@empresa.pt"
                        />
                        <input
                          type="text"
                          className="w-full rounded-md border px-3 py-1.5 text-sm"
                          value={ee.label}
                          onChange={(e) => updateEmpresaEmail(i, 'label', e.target.value)}
                          placeholder="Reclamações, Administrador..."
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="radio"
                          name="defaultEmail"
                          checked={ee.isDefault}
                          onChange={() => updateEmpresaEmail(i, 'isDefault', true)}
                        />
                        Email principal para este contacto
                      </label>
                    </div>
                    <button
                      onClick={() => removeEmpresaEmail(i)}
                      className="mt-1 shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Notificações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Escolha quando os condóminos recebem notificações por WhatsApp.
          </p>
          <label className="flex items-start gap-3">
            <input
              type="radio"
              name="notify"
              checked={form.notifyAllUpdates}
              onChange={() =>
                setForm({ ...form, notifyAllUpdates: true, notifyResolvedOnly: false, notifyOwnIssuesOnly: false })
              }
              className="mt-1"
            />
            <div>
              <p className="text-sm font-medium">Todas as atualizações</p>
              <p className="text-xs text-muted-foreground">
                Notificar em cada mudança de estado de qualquer ocorrência.
              </p>
            </div>
          </label>
          <label className="flex items-start gap-3">
            <input
              type="radio"
              name="notify"
              checked={form.notifyResolvedOnly}
              onChange={() =>
                setForm({ ...form, notifyAllUpdates: false, notifyResolvedOnly: true, notifyOwnIssuesOnly: false })
              }
              className="mt-1"
            />
            <div>
              <p className="text-sm font-medium">Apenas resoluções</p>
              <p className="text-xs text-muted-foreground">
                Notificar apenas quando uma ocorrência é resolvida.
              </p>
            </div>
          </label>
          <label className="flex items-start gap-3">
            <input
              type="radio"
              name="notify"
              checked={form.notifyOwnIssuesOnly}
              onChange={() =>
                setForm({ ...form, notifyAllUpdates: false, notifyResolvedOnly: false, notifyOwnIssuesOnly: true })
              }
              className="mt-1"
            />
            <div>
              <p className="text-sm font-medium">Apenas as minhas ocorrências</p>
              <p className="text-xs text-muted-foreground">
                Cada condómino só recebe notificações das ocorrências que reportou.
              </p>
            </div>
          </label>
        </CardContent>
      </Card>

      {/* Auto follow-up */}
      <Card>
        <CardHeader>
          <CardTitle>Follow-up automático</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Quando ativado, a Vera envia follow-ups automaticamente se a empresa não
            responder. Só funciona depois do primeiro email ser aprovado por um representante.
          </p>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={form.autoFollowup}
              onChange={(e) =>
                setForm({ ...form, autoFollowup: e.target.checked })
              }
              className="mt-1"
            />
            <div>
              <p className="text-sm font-medium">Ativar follow-up automático</p>
              <p className="text-xs text-muted-foreground">
                Alta confiança (sem resposta): envia automaticamente e notifica o representante.
                Baixa confiança (empresa respondeu mas não resolveu): cria rascunho para revisão.
              </p>
            </div>
          </label>
        </CardContent>
      </Card>

      {/* Invite */}
      <Card>
        <CardHeader>
          <CardTitle>Convite</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted-foreground">
                Código:{' '}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
                  {building.inviteCode}
                </code>
              </p>
              <p className="mt-1 truncate text-sm text-muted-foreground">
                Link:{' '}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {window.location.origin}/join?code={building.inviteCode}
                </code>
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(
                  `${window.location.origin}/join?code=${building.inviteCode}`,
                );
                toast.success('Link copiado!');
              }}
            >
              Copiar
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={handleRegenerateInvite}>
            Regenerar código de convite
          </Button>
          <p className="text-xs text-muted-foreground">
            O código anterior deixará de funcionar.
          </p>
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving} className="w-full">
        {saving ? 'A guardar...' : 'Guardar definições'}
      </Button>

      {/* Danger zone */}
      <Card className="border-clay-500/30">
        <CardHeader>
          <CardTitle className="text-clay-500">Zona de perigo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Estas ações são irreversíveis. Todos os dados do prédio, ocorrências,
            emails e membros serão eliminados.
          </p>
          <Button
            variant="outline"
            className="border-clay-500/50 text-clay-500 hover:bg-clay-50"
            onClick={handleDelete}
          >
            Eliminar prédio
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
