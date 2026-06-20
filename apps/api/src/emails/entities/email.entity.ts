import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Issue } from '../../issues/entities/issue.entity';

export enum EmailStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  DELIVERED = 'delivered',
  OPENED = 'opened',
  BOUNCED = 'bounced',
}

@Entity('emails')
export class Email {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'issue_id' })
  issueId: string;

  @ManyToOne(() => Issue, (issue) => issue.emails)
  @JoinColumn({ name: 'issue_id' })
  issue: Issue;

  @Column({ name: 'resend_id', nullable: true })
  resendId: string;

  @Column()
  subject: string;

  @Column({ type: 'text', name: 'body_html' })
  bodyHtml: string;

  @Column({ name: 'sent_to' })
  sentTo: string;

  @Column({ type: 'varchar', default: EmailStatus.DRAFT })
  status: EmailStatus;

  @Column({ name: 'is_followup', default: false })
  isFollowup: boolean;

  @Column({ name: 'followup_number', default: 0 })
  followupNumber: number;

  @Column({ name: 'opened_at', nullable: true })
  openedAt: Date;

  @Column({ name: 'delivered_at', nullable: true })
  deliveredAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
