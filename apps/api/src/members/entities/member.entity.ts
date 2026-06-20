import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Building } from '../../buildings/entities/building.entity';

export enum MemberRole {
  REPRESENTANTE = 'representante',
  CONDOMINO = 'condomino',
}

export enum MemberStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum OwnershipType {
  PROPRIETARIO = 'proprietario',
  INQUILINO = 'inquilino',
}

@Entity('members')
export class Member {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'clerk_user_id' })
  clerkUserId: string;

  @Column({ name: 'building_id' })
  buildingId: string;

  @ManyToOne(() => Building, (building) => building.members)
  @JoinColumn({ name: 'building_id' })
  building: Building;

  @Column({ type: 'varchar', default: MemberRole.CONDOMINO })
  role: MemberRole;

  @Column({ type: 'varchar', default: MemberStatus.PENDING })
  status: MemberStatus;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  fracao: string;

  @Column({
    type: 'varchar',
    nullable: true,
    name: 'ownership_type',
  })
  ownershipType: OwnershipType;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  permilagem: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
