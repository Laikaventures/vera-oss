import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum DocumentType {
  ATA = 'ata',
  ORCAMENTO = 'orcamento',
  REGULAMENTO = 'regulamento',
  SEGURO = 'seguro',
  FATURA = 'fatura',
  OUTRO = 'outro',
}

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'building_id' })
  buildingId: string;

  @Column({ name: 'issue_id', nullable: true })
  issueId: string;

  @Column({ name: 'uploaded_by_clerk_id' })
  uploadedByClerkId: string;

  @Column()
  filename: string;

  @Column()
  url: string;

  @Column({ name: 'doc_type', default: DocumentType.OUTRO })
  docType: string;

  @Column({ name: 'extracted_data', type: 'jsonb', nullable: true })
  extractedData: {
    summary?: string;
    dates?: string[];
    amounts?: string[];
    decisions?: string[];
    actionItems?: string[];
  } | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
