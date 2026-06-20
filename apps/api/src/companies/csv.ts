import { ManagementCompany } from './entities/management-company.entity';

/**
 * Shared CSV parsing + header mapping for company imports (used by both the
 * admin import endpoint and the `import:companies` CLI script).
 */
const HEADER_ALIASES: Record<string, string> = {
  name: 'name', nome: 'name', empresa: 'name', designacao: 'name', 'designação': 'name',
  nif: 'nif', nipc: 'nif', contribuinte: 'nif',
  email: 'email', 'e-mail': 'email',
  phone: 'phone', telefone: 'phone', tel: 'phone', contacto: 'phone',
  address: 'address', morada: 'address',
  postal_code: 'postalCode', codigo_postal: 'postalCode', 'codigo-postal': 'postalCode', cp: 'postalCode', 'código_postal': 'postalCode',
  concelho: 'concelho', municipio: 'concelho', 'município': 'concelho', localizacao: 'concelho', 'localização': 'concelho',
  distrito: 'distrito',
  website: 'website', site: 'website', url: 'website',
};

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',' || c === ';') {
      row.push(field); field = '';
    } else if (c === '\n') {
      row.push(field); rows.push(row); row = []; field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

/** Parse a companies CSV into partial entities, mapping PT/EN header aliases. */
export function parseCompaniesCsv(
  text: string,
  source = 'import',
): Partial<ManagementCompany>[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => HEADER_ALIASES[h.trim().toLowerCase()] || null);

  const out: Partial<ManagementCompany>[] = [];
  for (let i = 1; i < rows.length; i++) {
    const rec: any = { source };
    rows[i].forEach((val, idx) => {
      const key = headers[idx];
      if (!key || !val || !val.trim()) return;
      // A "Localização" cell is often "City, District, Country" → take the city.
      rec[key] = key === 'concelho' ? val.split(',')[0].trim() : val.trim();
    });
    if (rec.nif) rec.nif = String(rec.nif).replace(/\D/g, '') || undefined;
    if (rec.name) out.push(rec);
  }
  return out;
}

export function csvHasNameColumn(text: string): boolean {
  const first = parseCsv(text)[0] || [];
  return first.some((h) => HEADER_ALIASES[h.trim().toLowerCase()] === 'name');
}
