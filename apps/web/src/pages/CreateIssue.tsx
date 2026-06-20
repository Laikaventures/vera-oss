import { useState, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

interface Duplicate {
  id: string;
  title: string;
  similarity: number;
}

export default function CreateIssue() {
  const { buildingId } = useParams<{ buildingId: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [checking, setChecking] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    urgency: 'normal',
  });

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotos((prev) => [...prev, ...files]);
    const newPreviews = files.map((f) => URL.createObjectURL(f));
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const checkDuplicates = async () => {
    if (!form.title || !form.description) return;
    setChecking(true);
    try {
      const res = await api.post(`/buildings/${buildingId}/issues/check-duplicates`, {
        title: form.title,
        description: form.description,
      });
      setDuplicates(res.data);
    } catch {}
    setChecking(false);
  };

  const handleJoin = async (issueId: string) => {
    try {
      await api.post(`/issues/${issueId}/join`);
      toast.success('Juntou-se à ocorrência existente!');
      navigate(`/issues/${issueId}`);
    } catch {
      toast.error('Erro ao juntar-se à ocorrência');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post(`/buildings/${buildingId}/issues`, form);
      const issueId = res.data.id;

      if (photos.length > 0) {
        const formData = new FormData();
        photos.forEach((p) => formData.append('photos', p));
        await api.post(`/issues/${issueId}/photos`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success('Ocorrência reportada!');
      navigate(`/buildings/${buildingId}`);
    } catch {
      toast.error('Erro ao reportar ocorrência');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h2 className="text-2xl font-bold">Reportar ocorrência</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Título *</label>
          <input
            type="text"
            required
            className="w-full rounded-md border px-3 py-2"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Elevador avariado"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Descrição *
          </label>
          <textarea
            required
            rows={4}
            className="w-full rounded-md border px-3 py-2"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="O elevador não sobe ao 5º andar desde ontem..."
            onBlur={checkDuplicates}
          />
          {checking && (
            <p className="mt-1 text-xs text-muted-foreground">A verificar ocorrências semelhantes...</p>
          )}
          {duplicates.length > 0 && (
            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm font-medium text-amber-800">
                Ocorrências semelhantes encontradas:
              </p>
              <div className="mt-2 space-y-2">
                {duplicates.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-md bg-white p-2.5 text-sm">
                    <div>
                      <p className="font-medium">{d.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {Math.round(d.similarity * 100)}% semelhante
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/issues/${d.id}`}>
                        <Button variant="outline" size="sm">Ver</Button>
                      </Link>
                      <Button size="sm" onClick={() => handleJoin(d.id)}>
                        Juntar-me
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Ou continue para criar uma nova ocorrência.
              </p>
            </div>
          )}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Localização no prédio
          </label>
          <input
            type="text"
            className="w-full rounded-md border px-3 py-2"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="Elevador, Hall de entrada, Garagem..."
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Urgência</label>
          <select
            className="w-full rounded-md border px-3 py-2"
            value={form.urgency}
            onChange={(e) => setForm({ ...form, urgency: e.target.value })}
          >
            <option value="critical">Crítica (follow-up a cada 24h)</option>
            <option value="normal">Normal (follow-up a cada 5 dias)</option>
            <option value="low">Baixa (follow-up a cada 10 dias)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Fotos</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handlePhotos}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Adicionar fotos
          </Button>
          {previews.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {previews.map((src, i) => (
                <div key={i} className="group relative">
                  <img
                    src={src}
                    alt={`Foto ${i + 1}`}
                    className="h-20 w-20 rounded-md border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs text-white"
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'A reportar...' : 'Reportar'}
        </Button>
      </form>
    </div>
  );
}
