import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ReconciliationResult } from './reconciliation-result.entity';
import { Blockchain, Currency } from './player-wallet.entity';

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('blockchain_transactions')
export class BlockchainTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tx_hash: string;

  @Column()
  wallet_address: string;

  @Column({ type: 'enum', enum: Blockchain })
  blockchain: Blockchain;

  @Column({ nullable: true })
  from_address: string;

  @Column({ nullable: true })
  to_address: string;

  @Column({ type: 'decimal', precision: 24, scale: 8 })
  amount: number;

  @Column({ type: 'enum', enum: Currency })
  currency: Currency;

  @Column({ default: 0 })
  confirmations: number;

  @Column({ type: 'bigint', nullable: true })
  block_number: number;

  @Column({ type: 'timestamp with time zone', nullable: true })
  block_timestamp: Date;

  @Column({ type: 'decimal', precision: 24, scale: 8, nullable: true })
  gas_used: number;

  @Column({ type: 'decimal', precision: 24, scale: 8, nullable: true })
  gas_price: number;

  @Column({ type: 'decimal', precision: 24, scale: 8, nullable: true })
  transaction_fee: number;

  @Column({ type: 'enum', enum: TransactionStatus, default: TransactionStatus.PENDING })
  status: TransactionStatus;

  @Column({ nullable: true })
  is_incoming: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => ReconciliationResult, (result) => result.blockchainTransaction)
  reconciliationResults: ReconciliationResult[];
}
