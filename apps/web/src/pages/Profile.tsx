import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useUser } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';

interface Membership {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  fracao: string | null;
  role: string;
  ownershipType: string | null;
  permilagem: number | null;
  building: {
    id: string;
    address: string;
    name: string | null;
  };
}

export default function Profile() {
  const { user } = useUser();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    fracao: '',
    ownershipType: '',
    permilagem: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      const res = await api.get('/members/me');
      setMemberships(res.data);
    } catch {
      toast.error('Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const startEditing = (m: Membership) => {
    setEditingId(m.id);
    setForm({
      name: m.name || user?.fullName || '',
      email: m.email || user?.primaryEmailAddress?.emailAddress || '',
      phone: m.phone || '',
      fracao: m.fracao || '',
      ownershipType: m.ownershipType || '',
      permilagem: m.permilagem?.toString() || '',
    });
  };

  const handleSave = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      await api.patch(`/members/${editingId}/profile`, {
        ...form,
        permilagem: form.permilagem ? parseFloat(form.permilagem) : undefined,
        ownershipType: form.ownershipType || undefined,
      });
      toast.success('Perfil atualizado');
      setEditingId(null);
      fetchData();
    } catch {
      toast.error('Erro ao atualizar perfil');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-muted-foreground">A carregar...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h2 className="text-2xl font-bold">O meu perfil</h2>

      {memberships.length === 0 ? (
        <p className="text-muted-foreground">
          Ainda não faz parte de nenhum prédio.
        </p>
      ) : (
        <div className="space-y-4">
          {memberships.map((m) => (
            <Card key={m.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {m.building.name || m.building.address}
                  </CardTitle>
                  <Badge
                    variant={
                      m.role === 'representante' ? 'default' : 'secondary'
                    }
                  >
                    {m.role === 'representante'
                      ? 'Representante'
                      : 'Condómino'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {editingId === m.id ? (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Nome
                      </label>
                      <input
                        type="text"
                        className="w-full rounded-md border px-3 py-2"
                        value={form.name}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Email
                      </label>
                      <input
                        type="email"
                        className="w-full rounded-md border px-3 py-2"
                        value={form.email}
                        onChange={(e) =>
                          setForm({ ...form, email: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Telefone
                      </label>
                      <input
                        type="tel"
                        className="w-full rounded-md border px-3 py-2"
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: e.target.value })
                        }
                        placeholder="+351 912 345 678"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Fração
                      </label>
                      <input
                        type="text"
                        className="w-full rounded-md border px-3 py-2"
                        value={form.fracao}
                        onChange={(e) =>
                          setForm({ ...form, fracao: e.target.value })
                        }
                        placeholder="2º Esquerdo"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Tipo
                      </label>
                      <select
                        className="w-full rounded-md border px-3 py-2"
                        value={form.ownershipType}
                        onChange={(e) =>
                          setForm({ ...form, ownershipType: e.target.value })
                        }
                      >
                        <option value="">Selecionar...</option>
                        <option value="proprietario">Proprietário</option>
                        <option value="inquilino">Inquilino</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Permilagem
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className="w-full rounded-md border px-3 py-2"
                        value={form.permilagem}
                        onChange={(e) =>
                          setForm({ ...form, permilagem: e.target.value })
                        }
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'A guardar...' : 'Guardar'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setEditingId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Nome:</span>{' '}
                        {m.name || '—'}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Email:</span>{' '}
                        {m.email || '—'}
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          Telefone:
                        </span>{' '}
                        {m.phone || '—'}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Fração:</span>{' '}
                        {m.fracao || '—'}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Tipo:</span>{' '}
                        {m.ownershipType === 'proprietario'
                          ? 'Proprietário'
                          : m.ownershipType === 'inquilino'
                            ? 'Inquilino'
                            : '—'}
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          Permilagem:
                        </span>{' '}
                        {m.permilagem ?? '—'}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEditing(m)}
                    >
                      Editar perfil
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
