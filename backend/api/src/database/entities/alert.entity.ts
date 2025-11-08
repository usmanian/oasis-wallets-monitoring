import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum AlertType {
  LARGE_DEPOSIT = 'large_deposit',
  LARGE_WITHDRAWAL = 'large_withdrawal',
  RECONCILIATION_MISMATCH = 'reconciliation_mismatch',
  MISSING_TRANSACTION = 'missing_transaction',
  CONFIRMATION_DELAY = 'confirmation_delay',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
}

export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: AlertType })
  alert_type: AlertType;

  @Column({ type: 'enum', enum: AlertSeverity, default: AlertSeverity.MEDIUM })
  severity: AlertSeverity;

  @Column({ length: 500 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'uuid', nullable: true })
  casino_tx_id: string;

  @Column({ type: 'uuid', nullable: true })
  blockchain_tx_id: string;

  @Column({ type: 'uuid', nullable: true })
  reconciliation_id: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @Column({ default: false })
  acknowledged: boolean;

  @Column({ nullable: true })
  acknowledged_by: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  acknowledged_at: Date;

  @Column({ default: false })
  resolved: boolean;

  @Column({ nullable: true })
  resolved_by: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  resolved_at: Date;

  @CreateDateColumn()
  created_at: Date;
}
