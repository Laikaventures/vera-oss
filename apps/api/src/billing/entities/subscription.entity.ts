import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/** One subscription per account (Clerk user). */
@Entity('subscriptions')
export class Subscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'clerk_user_id', unique: true })
  clerkUserId: string;

  // none | trialing | active | past_due | canceled | lifetime
  @Column({ default: 'none' })
  status: string;

  // monthly | yearly | lifetime
  @Column({ nullable: true })
  plan: string;

  @Column({ name: 'stripe_customer_id', nullable: true })
  stripeCustomerId: string;

  @Column({ name: 'stripe_subscription_id', nullable: true })
  stripeSubscriptionId: string;

  @Column({ name: 'current_period_end', nullable: true })
  currentPeriodEnd: Date;

  // End of the card-free, app-managed trial (set when the representante creates
  // their first building). The gate treats a 'trialing' sub as active only
  // while now < trialEndsAt.
  @Column({ name: 'trial_ends_at', nullable: true })
  trialEndsAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
