import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Building } from '../../buildings/entities/building.entity';
import { Email } from '../../emails/entities/email.entity';

export enum IssueUrgency {
  CRITICAL = 'critical',
  NORMAL = 'normal',
  LOW = 'low',
}

export enum IssueStatus {
  REPORTED = 'reported',
  SENT_TO_EMPRESA = 'sent_to_empresa',
  WAITING = 'waiting',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
}

export enum IssueCategory {
  ELEVADOR = 'elevador',
  CANALIZACAO = 'canalizacao',
  ELETRICIDADE = 'eletricidade',
  ESTRUTURA = 'estrutura',
  PINTURA = 'pintura',
  LIMPEZA = 'limpeza',
  SEGURANCA = 'seguranca',
  JARDIM_EXTERIOR = 'jardim_exterior',
  GARAGEM = 'garagem',
  TELHADO_COBERTURA = 'telhado_cobertura',
  EQUIPAMENTOS_COMUNS = 'equipamentos_comuns',
  OUTRO = 'outro',
}

@Entity('issues')
export class Issue {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'building_id' })
  buildingId: string;

  @ManyToOne(() => Building, (building) => building.issues)
  @JoinColumn({ name: 'building_id' })
  building: Building;

  @Column({ name: 'reported_by_clerk_id' })
  reportedByClerkId: string;

  @Column()
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ nullable: true })
  location: string;

  @Column({ type: 'varchar', default: IssueUrgency.NORMAL })
  urgency: IssueUrgency;

  @Column({ type: 'varchar', default: IssueStatus.REPORTED })
  status: IssueStatus;

  @Column({
    type: 'varchar',
    default: IssueCategory.OUTRO,
    nullable: true,
  })
  category: IssueCategory;

  @Column('text', { array: true, default: '{}', name: 'photo_urls' })
  photoUrls: string[];

  @Column({ name: 'affected_count', default: 1 })
  affectedCount: number;

  @Column('text', { array: true, default: '{}', name: 'affected_clerk_ids' })
  affectedClerkIds: string[];

  @Column({ name: 'resolved_at', nullable: true })
  resolvedAt: Date;

  @Column({ name: 'checkin_sent', default: false })
  checkinSent: boolean;

  @Column({ name: 'original_language', nullable: true })
  originalLanguage: string;

  @Column({ name: 'original_text', type: 'text', nullable: true })
  originalText: string;

  @Column({ name: 'cost_estimate', type: 'jsonb', nullable: true })
  costEstimate: { min: number; max: number; note: string } | null;

  @Column({ name: 'pattern_insight', type: 'text', nullable: true })
  patternInsight: string;

  @Column({ name: 'last_reply_analysis', type: 'jsonb', nullable: true })
  lastReplyAnalysis: {
    classification: string;
    summary: string;
    recommendation: string;
    analyzedAt: string;
  } | null;

  @OneToMany(() => Email, (email) => email.issue)
  emails: Email[];

  @Column({ name: 'next_followup_at', nullable: true })
  nextFollowupAt: Date;

  @Column({ name: 'followup_count', default: 0 })
  followupCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
