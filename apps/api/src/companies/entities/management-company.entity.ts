import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Reference list of condominium management companies (CAE 68322) that
 * condóminos can pick from during onboarding to auto-fill their building's
 * empresa fields. Populated cleanly via: on-demand NIF lookup, crowdsourced
 * additions (deduped by NIF), and one-off CSV imports of licensed datasets.
 */
@Entity('management_companies')
export class ManagementCompany {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  name: string;

  // One company == one NIF; unique so crowdsource/import/lookup all dedupe.
  @Column({ type: 'varchar', nullable: true, unique: true })
  nif: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  address: string;

  @Column({ name: 'postal_code', nullable: true })
  postalCode: string;

  @Column({ nullable: true })
  concelho: string;

  @Column({ nullable: true })
  distrito: string;

  @Column({ nullable: true })
  website: string;

  @Column({ nullable: true, default: '68322' })
  cae: string;

  // 'crowdsource' | 'nif_api' | 'import' | 'official'
  @Column({ default: 'crowdsource' })
  source: string;

  @Column({ default: false })
  verified: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
