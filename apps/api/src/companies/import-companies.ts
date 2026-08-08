import 'reflect-metadata';
import { readFileSync } from 'fs';
import { DataSource } from 'typeorm';
import { ManagementCompany } from './entities/management-company.entity';
import { parseCompaniesCsv, csvHasNameColumn } from './csv';
import { getSslConfig } from '../config/database.config';

/**
 * Bulk-import condominium management companies from a CSV — e.g. a licensed
 * export (Racius / Informa D&B / Amplemarket / Infoempresas) or any clean list.
 * Deduplicates by NIF when present, otherwise by name. Reads the DB connection
 * from the same env vars as the app.
 *
 *   npm run import:companies -- path/to/companies.csv
 *
 * Recognised headers (case-insensitive, PT/EN aliases): name|nome|empresa,
 * nif|nipc, email, phone|telefone, address|morada, postal_code|cp,
 * concelho|municipio|localização, distrito, website|site|url.
 */
async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: npm run import:companies -- <file.csv>');
    process.exit(1);
  }

  const text = readFileSync(file, 'utf8');
  if (!csvHasNameColumn(text)) {
    console.error('CSV must have a recognised name column (name|nome|empresa).');
    process.exit(1);
  }
  const records = parseCompaniesCsv(text, 'import');
  if (records.length === 0) {
    console.error('No data rows found in CSV.');
    process.exit(1);
  }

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
  for (const rec of records) {
    let existing: ManagementCompany | null = null;
    if (rec.nif) {
      existing = await repo.findOne({ where: { nif: rec.nif } });
    } else if (rec.name) {
      existing = await repo
        .createQueryBuilder('c')
        .where('LOWER(c.name) = LOWER(:name)', { name: rec.name })
        .getOne();
    }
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
  console.log(`Imported/updated ${imported}. Total companies: ${total}`);
  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
