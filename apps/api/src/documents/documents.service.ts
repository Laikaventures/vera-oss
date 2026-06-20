import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Document } from './entities/document.entity';
import { Issue } from '../issues/entities/issue.entity';
import { Building } from '../buildings/entities/building.entity';
import { AiService } from '../ai/ai.service';
import { PdfService } from './pdf.service';
import { BuildingsService } from '../buildings/buildings.service';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private documentsRepo: Repository<Document>,
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
    @InjectRepository(Building)
    private buildingsRepo: Repository<Building>,
    private aiService: AiService,
    private pdfService: PdfService,
    private buildingsService: BuildingsService,
  ) {}

  async upload(
    buildingId: string,
    clerkUserId: string,
    file: { filename: string; mimetype: string },
    issueId?: string,
  ): Promise<Document> {
    const url = `/uploads/${file.filename}`;
    let extractedData: Document['extractedData'] = null;
    let docType = 'outro';

    // AI extraction for PDFs
    if (file.mimetype === 'application/pdf') {
      try {
        const filePath = join(process.cwd(), 'uploads', file.filename);
        const base64 = readFileSync(filePath).toString('base64');
        const extracted = await this.aiService.extractFromPdf(base64, file.mimetype);
        docType = extracted.docType;
        extractedData = {
          summary: extracted.summary,
          dates: extracted.dates,
          amounts: extracted.amounts,
          decisions: extracted.decisions,
          actionItems: extracted.actionItems,
        };
      } catch {}
    }

    const document = this.documentsRepo.create({
      buildingId,
      issueId: issueId || undefined,
      uploadedByClerkId: clerkUserId,
      filename: file.filename,
      url,
      docType,
      extractedData,
    });
    return this.documentsRepo.save(document);
  }

  async findByBuilding(buildingId: string): Promise<Document[]> {
    return this.documentsRepo.find({
      where: { buildingId },
      order: { createdAt: 'DESC' },
    });
  }

  async findByIssue(issueId: string): Promise<Document[]> {
    return this.documentsRepo.find({
      where: { issueId },
      order: { createdAt: 'DESC' },
    });
  }

  async compareQuotes(filenames: string[]): Promise<any> {
    const quotes = filenames.map((filename) => {
      const filePath = join(process.cwd(), 'uploads', filename);
      const base64 = readFileSync(filePath).toString('base64');
      return { filename, base64, mimeType: 'application/pdf' };
    });
    return this.aiService.compareQuotes(quotes);
  }

  async generateAssembleiaReport(buildingId: string): Promise<Buffer> {
    const building = await this.buildingsRepo.findOne({ where: { id: buildingId } });
    if (!building) throw new NotFoundException('Building not found');

    const score = await this.buildingsService.getEmpresaScore(buildingId);
    const issues = await this.issuesRepo.find({
      where: { buildingId },
      relations: { emails: true },
      order: { createdAt: 'DESC' },
    });

    return this.pdfService.generateAssembleiaReport({
      buildingName: building.name || building.address,
      buildingAddress: building.address,
      empresaName: building.empresaName || 'Gestão própria',
      generatedAt: new Date().toLocaleDateString('pt-PT', {
        day: 'numeric', month: 'long', year: 'numeric',
      }),
      score,
      issues: issues.map((i) => ({
        title: i.title,
        category: i.category,
        status: i.status,
        urgency: i.urgency,
        createdAt: new Date(i.createdAt).toISOString(),
        emailCount: i.emails?.filter((e) => e.status !== 'draft').length || 0,
      })),
    });
  }

  async generateInsuranceClaim(issueId: string): Promise<Buffer> {
    const issue = await this.issuesRepo.findOne({
      where: { id: issueId },
      relations: { emails: true },
    });
    if (!issue) throw new NotFoundException('Issue not found');
    const building = await this.buildingsRepo.findOne({ where: { id: issue.buildingId } });

    const timeline: Array<{ date: string; event: string }> = [
      { date: new Date(issue.createdAt).toLocaleDateString('pt-PT'), event: 'Ocorrência reportada' },
    ];
    (issue.emails || [])
      .filter((e) => e.status !== 'draft')
      .forEach((e) => {
        timeline.push({
          date: new Date(e.createdAt).toLocaleDateString('pt-PT'),
          event: `Email enviado à empresa de gestão${e.openedAt ? ' (lido)' : ''}`,
        });
      });
    if (issue.resolvedAt) {
      timeline.push({ date: new Date(issue.resolvedAt).toLocaleDateString('pt-PT'), event: 'Resolução registada' });
    }

    return this.pdfService.generateInsuranceClaim({
      buildingName: building?.name || building?.address || '',
      buildingAddress: building?.address || '',
      issueTitle: issue.title,
      issueDescription: issue.description,
      issueDate: new Date(issue.createdAt).toLocaleDateString('pt-PT'),
      category: issue.category,
      photoCount: issue.photoUrls?.length || 0,
      timeline,
    });
  }
}
