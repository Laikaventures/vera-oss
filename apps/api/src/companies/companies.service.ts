import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ManagementCompany } from './entities/management-company.entity';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(ManagementCompany)
    private repo: Repository<ManagementCompany>,
  ) {}

  /** Typeahead search by name or NIF; verified companies first. */
  async search(q: string, limit = 20): Promise<ManagementCompany[]> {
    const term = (q || '').trim();
    if (!term) {
      return this.repo.find({
        order: { verified: 'DESC', name: 'ASC' },
        take: limit,
      });
    }
    const like = `%${term}%`;
    return this.repo
      .createQueryBuilder('c')
      .where('c.name ILIKE :like', { like })
      .orWhere('c.nif ILIKE :like', { like })
      .orderBy('c.verified', 'DESC')
      .addOrderBy('c.name', 'ASC')
      .limit(limit)
      .getMany();
  }

  async findById(id: string): Promise<ManagementCompany> {
    const company = await this.repo.findOne({ where: { id } });
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  findByNif(nif: string): Promise<ManagementCompany | null> {
    const clean = (nif || '').replace(/\D/g, '');
    if (!clean) return Promise.resolve(null);
    return this.repo.findOne({ where: { nif: clean } });
  }

  /**
   * Insert or update, deduplicated by NIF when present, otherwise by exact
   * (case-insensitive) name — so crowdsourced entries with no NIF don't pile
   * up duplicates as multiple buildings name the same company.
   */
  async upsert(data: Partial<ManagementCompany>): Promise<ManagementCompany> {
    const clean = data.nif ? data.nif.replace(/\D/g, '') : undefined;
    let existing: ManagementCompany | null = null;
    if (clean) {
      existing = await this.repo.findOne({ where: { nif: clean } });
    } else if (data.name) {
      existing = await this.repo
        .createQueryBuilder('c')
        .where('LOWER(c.name) = LOWER(:name)', { name: data.name })
        .getOne();
    }
    if (existing) {
      // Only fill blanks / overwrite with provided data; never null-out.
      for (const [k, v] of Object.entries({ ...data, nif: clean })) {
        if (v !== undefined && v !== null && v !== '') (existing as any)[k] = v;
      }
      return this.repo.save(existing);
    }
    return this.repo.save(this.repo.create({ ...data, nif: clean }));
  }

  /** Bulk import (e.g. a licensed CAE 68322 CSV export). Returns rows imported. */
  async importMany(rows: Partial<ManagementCompany>[]): Promise<number> {
    let n = 0;
    for (const row of rows) {
      if (!row.name) continue;
      await this.upsert({ source: 'import', ...row });
      n++;
    }
    return n;
  }

  count(): Promise<number> {
    return this.repo.count();
  }
}
