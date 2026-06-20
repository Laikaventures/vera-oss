import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';

interface AssembleiaData {
  buildingName: string;
  buildingAddress: string;
  empresaName: string;
  generatedAt: string;
  score: {
    score: number | null;
    resolutionRate: number | null;
    responseRate: number | null;
    avgResolutionDays: number | null;
    ignored: number;
  };
  issues: Array<{
    title: string;
    category: string;
    status: string;
    urgency: string;
    createdAt: string;
    emailCount: number;
  }>;
}

@Injectable()
export class PdfService {
  private readonly terracotta = '#CC6633';
  private readonly stone = '#5C5448';
  private readonly dark = '#1C1916';

  async generateAssembleiaReport(data: AssembleiaData): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Header
      doc.fillColor(this.terracotta).fontSize(24).font('Helvetica-Bold')
        .text('Vera', 50, 50);
      doc.fillColor(this.stone).fontSize(10).font('Helvetica')
        .text('Relatório para Assembleia de Condóminos', 50, 80);

      doc.moveDown(2);
      doc.fillColor(this.dark).fontSize(18).font('Helvetica-Bold')
        .text(data.buildingName);
      doc.fillColor(this.stone).fontSize(11).font('Helvetica')
        .text(data.buildingAddress);
      doc.text(`Empresa de gestão: ${data.empresaName}`);
      doc.fillColor('#A89E8E').fontSize(9)
        .text(`Gerado em ${data.generatedAt}`);

      // Score section
      doc.moveDown(2);
      doc.fillColor(this.dark).fontSize(14).font('Helvetica-Bold')
        .text('Avaliação da Empresa de Gestão');
      doc.moveDown(0.5);

      const scoreColor = (data.score.score ?? 0) >= 70 ? '#4F7A52'
        : (data.score.score ?? 0) >= 40 ? '#C98A1E' : '#B23B2E';
      doc.fillColor(scoreColor).fontSize(36).font('Helvetica-Bold')
        .text(`${data.score.score ?? '—'}/100`);

      doc.moveDown(0.5);
      doc.fillColor(this.stone).fontSize(11).font('Helvetica');
      doc.text(`Taxa de resolução: ${data.score.resolutionRate ?? '—'}${data.score.resolutionRate !== null ? '%' : ''}`);
      doc.text(`Taxa de resposta: ${data.score.responseRate ?? '—'}${data.score.responseRate !== null ? '%' : ''}`);
      doc.text(`Tempo médio de resolução: ${data.score.avgResolutionDays !== null ? data.score.avgResolutionDays + ' dias' : '—'}`);
      doc.text(`Ocorrências ignoradas (sem resposta há 14+ dias): ${data.score.ignored}`);

      // Issues table
      doc.moveDown(2);
      doc.fillColor(this.dark).fontSize(14).font('Helvetica-Bold')
        .text(`Ocorrências (${data.issues.length})`);
      doc.moveDown(0.5);

      const statusLabels: Record<string, string> = {
        reported: 'Reportado', sent_to_empresa: 'Enviado', waiting: 'Em Espera',
        in_progress: 'Em Resolução', resolved: 'Resolvido',
      };

      doc.fontSize(10).font('Helvetica');
      data.issues.forEach((issue) => {
        if (doc.y > 720) doc.addPage();
        const urgColor = issue.urgency === 'critical' ? '#B23B2E'
          : issue.urgency === 'normal' ? '#C98A1E' : '#4F7A52';
        doc.fillColor(urgColor).font('Helvetica-Bold').text('● ', { continued: true });
        doc.fillColor(this.dark).font('Helvetica-Bold').text(issue.title, { continued: false });
        doc.fillColor(this.stone).font('Helvetica').fontSize(9)
          .text(`${issue.category} · ${statusLabels[issue.status] || issue.status} · ${issue.emailCount} email(s) · ${new Date(issue.createdAt).toLocaleDateString('pt-PT')}`);
        doc.fontSize(10);
        doc.moveDown(0.5);
      });

      // Footer
      doc.moveDown(2);
      doc.fillColor('#A89E8E').fontSize(8).font('Helvetica')
        .text('Este relatório foi gerado automaticamente pela plataforma Vera com base no histórico de ocorrências e comunicações do condomínio.', { align: 'center' });

      doc.end();
    });
  }

  async generateInsuranceClaim(data: {
    buildingName: string;
    buildingAddress: string;
    issueTitle: string;
    issueDescription: string;
    issueDate: string;
    category: string;
    photoCount: number;
    timeline: Array<{ date: string; event: string }>;
  }): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fillColor(this.terracotta).fontSize(20).font('Helvetica-Bold')
        .text('Participação de Sinistro', 50, 50);
      doc.fillColor(this.stone).fontSize(10).font('Helvetica')
        .text('Documento preparado pela plataforma Vera', 50, 75);

      doc.moveDown(2);
      doc.fillColor(this.dark).fontSize(11).font('Helvetica-Bold').text('Identificação');
      doc.font('Helvetica').fillColor(this.stone)
        .text(`Edifício: ${data.buildingName}`)
        .text(`Morada: ${data.buildingAddress}`)
        .text(`Data da ocorrência: ${data.issueDate}`);

      doc.moveDown(1);
      doc.fillColor(this.dark).font('Helvetica-Bold').text('Descrição do sinistro');
      doc.font('Helvetica').fillColor(this.stone)
        .text(`${data.issueTitle}`, { continued: false })
        .text(data.issueDescription);
      doc.text(`Categoria: ${data.category}`);
      doc.text(`Fotografias anexadas: ${data.photoCount}`);

      doc.moveDown(1);
      doc.fillColor(this.dark).font('Helvetica-Bold').text('Cronologia');
      doc.font('Helvetica').fillColor(this.stone);
      data.timeline.forEach((t) => {
        doc.text(`${t.date} — ${t.event}`);
      });

      doc.moveDown(2);
      doc.fillColor('#A89E8E').fontSize(8)
        .text('Documento indicativo. Reveja e complete com os dados da apólice antes de submeter à seguradora.', { align: 'center' });

      doc.end();
    });
  }
}
