import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Member } from '../../members/entities/member.entity';
import { Issue } from '../../issues/entities/issue.entity';

@Entity('buildings')
export class Building {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  address: string;

  @Column({ nullable: true })
  name: string;

  @Column({ name: 'postal_code', nullable: true })
  postalCode: string;

  @Column({ nullable: true })
  concelho: string;

  @Column({ nullable: true })
  freguesia: string;

  @Column({ name: 'num_fracoes', nullable: true })
  numFracoes: number;

  @Column({ name: 'year_built', nullable: true })
  yearBuilt: number;

  @Column({ nullable: true })
  nif: string;

  @Column({ name: 'management_type', default: 'empresa' })
  managementType: string;

  @Column({ name: 'empresa_name', nullable: true })
  empresaName: string;

  @Column({ name: 'empresa_email', nullable: true })
  empresaEmail: string;

  @Column({ name: 'empresa_nif', nullable: true })
  empresaNif: string;

  @Column({ name: 'empresa_phone', nullable: true })
  empresaPhone: string;

  @Column({ name: 'empresa_address', nullable: true })
  empresaAddress: string;

  @Column({ name: 'empresa_website', nullable: true })
  empresaWebsite: string;

  @Column({ type: 'jsonb', name: 'empresa_emails', default: '[]' })
  empresaEmails: Array<{ email: string; label: string; isDefault: boolean }>;

  @Column({ name: 'notify_all_updates', default: true })
  notifyAllUpdates: boolean;

  @Column({ name: 'notify_resolved_only', default: false })
  notifyResolvedOnly: boolean;

  @Column({ name: 'notify_own_issues_only', default: false })
  notifyOwnIssuesOnly: boolean;

  @Column({ name: 'auto_followup', default: false })
  autoFollowup: boolean;

  @Column({ name: 'invite_code', unique: true })
  inviteCode: string;

  @OneToMany(() => Member, (member) => member.building)
  members: Member[];

  @OneToMany(() => Issue, (issue) => issue.building)
  issues: Issue[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
