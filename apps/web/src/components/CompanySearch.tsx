import { useEffect, useRef, useState } from 'react';
import api from '@/lib/api';

export interface Company {
  id: string;
  name: string;
  nif?: string | null;
  email?: string | null;
  phone?: string | null;
  concelho?: string | null;
  website?: string | null;
  source?: string;
  verified?: boolean;
}

interface Props {
  value: string;
  onChange: (name: string) => void;
  onSelect: (company: Company) => void;
  placeholder?: string;
}

/**
 * Typeahead over /companies. Free text is allowed — if the user doesn't pick a
 * suggestion, whatever they typed is kept as the company name (manual entry).
 */
export default function CompanySearch({
  value,
  onChange,
  onSelect,
  placeholder,
}: Props) {
  const [results, setResults] = useState<Company[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const justPicked = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (justPicked.current) {
      justPicked.current = false;
      return;
    }
    const q = value.trim();
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await api.get('/companies', { params: { q } });
        setResults(res.data || []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [value]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div className="relative" ref={boxRef}>
      <input
        type="text"
        className="w-full rounded-md border px-3 py-2.5"
        value={value}
        placeholder={placeholder || 'Procure ou escreva o nome da empresa'}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => {
          if (results.length) setOpen(true);
        }}
      />
      {open && (loading || results.length > 0) && (
        <div className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-white shadow-lg">
          {loading && (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              A procurar…
            </div>
          )}
          {results.map((c) => (
            <button
              key={c.id}
              type="button"
              className="flex w-full flex-col items-start gap-0.5 border-b px-3 py-2 text-left last:border-b-0 hover:bg-stone-50"
              onClick={() => {
                justPicked.current = true;
                setOpen(false);
                onChange(c.name);
                onSelect(c);
              }}
            >
              <span className="text-sm font-medium">{c.name}</span>
              <span className="text-xs text-muted-foreground">
                {[c.concelho, c.nif ? `NIF ${c.nif}` : null]
                  .filter(Boolean)
                  .join(' · ') || 'sem detalhes'}
                {c.source === 'osm' ? ' · OpenStreetMap' : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
