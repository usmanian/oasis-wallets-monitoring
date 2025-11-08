import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Player } from './player.entity';

export enum Blockchain {
  ETHEREUM = 'ethereum',
  BITCOIN = 'bitcoin',
  BSC = 'bsc',
  POLYGON = 'polygon',
  TRON = 'tron',
  AVALANCHE = 'avalanche',
  ARBITRUM = 'arbitrum',
  OPTIMISM = 'optimism',
  BASE = 'base',
}

export enum Currency {
  BTC = 'BTC',
  ETH = 'ETH',
  BNB = 'BNB',
  USDT = 'USDT',
  USDC = 'USDC',
  MATIC = 'MATIC',
  TRX = 'TRX',
  AVAX = 'AVAX',
  DAI = 'DAI',
  BUSD = 'BUSD',
}

@Entity('player_wallets')
export class PlayerWallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  player_id: string;

  @Column()
  wallet_address: string;

  @Column({ type: 'enum', enum: Blockchain })
  blockchain: Blockchain;

  @Column({ type: 'enum', enum: Currency })
  currency: Currency;

  @Column({ nullable: true })
  label: string;

  @Column({ default: true })
  is_active: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true })
  last_monitored_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => Player, (player) => player.wallets)
  @JoinColumn({ name: 'player_id' })
  player: Player;
}
