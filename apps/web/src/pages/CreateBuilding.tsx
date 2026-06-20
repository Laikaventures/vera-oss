import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import CompanySearch, { type Company } from '@/components/CompanySearch';

export default function CreateBuilding() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    address: '',
    name: '',
    empresaName: '',
    empresaEmail: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/buildings', form);
      // P1: enrich the shared company list with the email the user provided.
      if (form.empresaName) {
        api
          .post('/companies', {
            name: form.empresaName,
            email: form.empresaEmail || undefined,
          })
          .catch(() => {});
      }
      toast.success('Prédio criado com sucesso!');
      navigate(`/buildings/${res.data.id}`);
    } catch {
      toast.error('Erro ao criar prédio');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h2 className="text-2xl font-bold">Adicionar prédio</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Morada *
          </label>
          <input
            type="text"
            required
            className="w-full rounded-md border px-3 py-2"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Rua das Flores 123, 1º andar, Lisboa"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Nome do prédio (opcional)
          </label>
          <input
            type="text"
            className="w-full rounded-md border px-3 py-2"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Edifício Aurora"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Empresa de gestão *
          </label>
          <CompanySearch
            value={form.empresaName}
            placeholder="Procure pelo nome ou NIF…"
            onChange={(name) =>
              setForm((prev) => ({ ...prev, empresaName: name }))
            }
            onSelect={(c: Company) =>
              setForm((prev) => ({
                ...prev,
                empresaName: c.name,
                empresaEmail: c.email || prev.empresaEmail,
              }))
            }
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Escolha da lista — ou escreva, se não estiver lá.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Email da empresa *
          </label>
          <input
            type="email"
            required
            className="w-full rounded-md border px-3 py-2"
            value={form.empresaEmail}
            onChange={(e) => setForm({ ...form, empresaEmail: e.target.value })}
            placeholder="geral@lojadocondominio.pt"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'A criar...' : 'Criar prédio'}
        </Button>
      </form>
    </div>
  );
}
