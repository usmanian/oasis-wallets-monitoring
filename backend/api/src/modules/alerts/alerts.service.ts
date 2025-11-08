import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from '../../database/entities';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private alertRepository: Repository<Alert>,
  ) {}

  async getAlerts() {
    return this.alertRepository.find({
      take: 100,
      order: { created_at: 'DESC' },
    });
  }

  async getActiveAlerts() {
    return this.alertRepository.find({
      where: { resolved: false },
      order: { severity: 'DESC', created_at: 'DESC' },
    });
  }

  async acknowledgeAlert(id: string) {
    await this.alertRepository.update(id, {
      acknowledged: true,
      acknowledged_at: new Date(),
      acknowledged_by: 'system',
    });
    return { message: 'Alert acknowledged' };
  }

  async resolveAlert(id: string) {
    await this.alertRepository.update(id, {
      resolved: true,
      resolved_at: new Date(),
      resolved_by: 'system',
    });
    return { message: 'Alert resolved' };
  }
}
