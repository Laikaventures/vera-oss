import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

export default function JoinBuilding() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    inviteCode: searchParams.get('code') || '',
    name: '',
    fracao: '',
    ownershipType: '',
    permilagem: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/members/join', {
        ...form,
        permilagem: form.permilagem ? parseFloat(form.permilagem) : undefined,
        ownershipType: form.ownershipType || undefined,
      });
      navigate('/');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h2 className="text-2xl font-bold">Juntar-se a um prédio</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Código de convite *
          </label>
          <input
            type="text"
            required
            className="w-full rounded-md border px-3 py-2"
            value={form.inviteCode}
            onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Nome</label>
          <input
            type="text"
            className="w-full rounded-md border px-3 py-2"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Fração</label>
          <input
            type="text"
            className="w-full rounded-md border px-3 py-2"
            value={form.fracao}
            onChange={(e) => setForm({ ...form, fracao: e.target.value })}
            placeholder="2º Esquerdo"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Tipo</label>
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
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'A enviar pedido...' : 'Pedir adesão'}
        </Button>
      </form>
    </div>
  );
}
