import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { CasinoTransaction } from './casino-transaction.entity';
import { BlockchainTransaction } from './blockchain-transaction.entity';

export enum ReconciliationStatus {
  PENDING = 'pending',
  MATCHED = 'matched',
  MISMATCHED = 'mismatched',
  MISSING_BLOCKCHAIN = 'missing_blockchain',
  MISSING_CASINO = 'missing_casino',
  MANUAL_REVIEW = 'manual_review',
}

@Entity('reconciliation_results')
export class ReconciliationResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  casino_tx_id: string;

  @Column({ type: 'uuid', nullable: true })
  blockchain_tx_id: string;

  @Column({ type: 'enum', enum: ReconciliationStatus, default: ReconciliationStatus.PENDING })
  status: ReconciliationStatus;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  match_score: number;

  @Column({ type: 'decimal', precision: 24, scale: 8, nullable: true })
  amount_difference: number;

  @Column({ type: 'integer', nullable: true })
  time_difference_seconds: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  reviewed_by: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  reviewed_at: Date;

  @Column({ default: false })
  auto_matched: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => CasinoTransaction, (transaction) => transaction.reconciliationResults)
  @JoinColumn({ name: 'casino_tx_id' })
  casinoTransaction: CasinoTransaction;

  @ManyToOne(() => BlockchainTransaction, (transaction) => transaction.reconciliationResults)
  @JoinColumn({ name: 'blockchain_tx_id' })
  blockchainTransaction: BlockchainTransaction;
}
