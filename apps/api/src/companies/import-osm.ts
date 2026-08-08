import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { ManagementCompany } from './entities/management-company.entity';
import { getSslConfig } from '../config/database.config';

/**
 * Seed management companies from OpenStreetMap (office=property_management in
 * Portugal) via the Overpass API. OSM data is open under the ODbL — when you
 * DISPLAY these companies you must attribute "© OpenStreetMap contributors".
 *
 *   npm run import:osm
 *
 * Coverage is small (~tens of companies) — this is a clean free seed, not a
 * complete list. Deduplicated by name so it's safe to re-run.
 */
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const QUERY = `
[out:json][timeout:90];
area["ISO3166-1"="PT"]->.pt;
nwr["office"="property_management"](area.pt);
out tags center;
`;

function tag(tags: any, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = tags?.[k];
    if (v && String(v).trim()) return String(v).trim();
  }
  return undefined;
}

async function main() {
  const url = `${OVERPASS_URL}?data=${encodeURIComponent(QUERY)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Vera-condominio-app/1.0 (https://speakwithkora.ai)',
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    console.error(`Overpass error: HTTP ${res.status}`);
    process.exit(1);
  }
  const data: any = await res.json();
  const elements: any[] = data?.elements || [];

  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: getSslConfig(),
    entities: [ManagementCompany],
    synchronize: false,
  });
  await ds.initialize();
  const repo = ds.getRepository(ManagementCompany);

  let imported = 0;
  let skipped = 0;
  for (const el of elements) {
    const tags = el.tags || {};
    const name = tag(tags, 'name', 'official_name', 'operator');
    if (!name) {
      skipped++;
      continue;
    }
    const street = tag(tags, 'addr:street');
    const houseNumber = tag(tags, 'addr:housenumber');
    const address =
      [street, houseNumber].filter(Boolean).join(' ') || undefined;

    const rec: Partial<ManagementCompany> = {
      name,
      phone: tag(tags, 'phone', 'contact:phone'),
      email: tag(tags, 'email', 'contact:email'),
      website: tag(tags, 'website', 'contact:website'),
      address,
      postalCode: tag(tags, 'addr:postcode'),
      concelho: tag(tags, 'addr:city'),
      source: 'osm',
      cae: '68322',
      verified: false,
    };

    // Dedup by name (OSM rarely has NIF) so re-runs update rather than duplicate.
    const existing = await repo
      .createQueryBuilder('c')
      .where('LOWER(c.name) = LOWER(:name)', { name })
      .getOne();
    if (existing) {
      for (const [k, v] of Object.entries(rec)) {
        if (v !== undefined && v !== null && v !== '') (existing as any)[k] = v;
      }
      await repo.save(existing);
    } else {
      await repo.save(repo.create(rec));
    }
    imported++;
  }

  const total = await repo.count();
  console.log(
    `OSM: ${elements.length} elements, imported/updated ${imported}, skipped ${skipped} (no name). Total companies: ${total}`,
  );
  console.log('Attribution required when displaying: © OpenStreetMap contributors (ODbL).');
  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
