import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { PlayerWallet } from './player-wallet.entity';
import { CasinoTransaction } from './casino-transaction.entity';

@Entity('players')
export class Player {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  player_id: string;

  @Column({ nullable: true })
  username: string;

  @Column({ nullable: true })
  email: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => PlayerWallet, (wallet) => wallet.player)
  wallets: PlayerWallet[];

  @OneToMany(() => CasinoTransaction, (transaction) => transaction.player)
  transactions: CasinoTransaction[];
}
