import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Player } from './player.entity';
import { ReconciliationResult } from './reconciliation-result.entity';
import { Blockchain, Currency } from './player-wallet.entity';

export enum TransactionType {
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
}

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('casino_transactions')
export class CasinoTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: true })
  platform_tx_id: string;

  @Column({ type: 'uuid', nullable: true })
  player_id: string;

  @Column()
  wallet_address: string;

  @Column({ type: 'enum', enum: TransactionType })
  transaction_type: TransactionType;

  @Column({ type: 'decimal', precision: 24, scale: 8 })
  amount: number;

  @Column({ type: 'enum', enum: Currency })
  currency: Currency;

  @Column({ type: 'enum', enum: Blockchain, nullable: true })
  blockchain: Blockchain;

  @Column({ type: 'enum', enum: TransactionStatus, default: TransactionStatus.PENDING })
  status: TransactionStatus;

  @Column({ type: 'timestamp with time zone', nullable: true })
  platform_created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  platform_updated_at: Date;

  @Column({ default: 'api' })
  source: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => Player, (player) => player.transactions)
  @JoinColumn({ name: 'player_id' })
  player: Player;

  @OneToMany(() => ReconciliationResult, (result) => result.casinoTransaction)
  reconciliationResults: ReconciliationResult[];
}
