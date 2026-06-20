import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('legal_deadlines')
export class LegalDeadline {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'building_id' })
  buildingId: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'last_date', type: 'date', nullable: true })
  lastDate: string;

  @Column({ name: 'next_due', type: 'date' })
  nextDue: string;

  @Column({ name: 'frequency_months', default: 12 })
  frequencyMonths: number;

  @Column({ name: 'alerted', default: false })
  alerted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
