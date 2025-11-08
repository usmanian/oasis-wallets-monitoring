import { Controller, Get, Post, Patch, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all alerts' })
  async getAlerts() {
    return this.alertsService.getAlerts();
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active (unresolved) alerts' })
  async getActiveAlerts() {
    return this.alertsService.getActiveAlerts();
  }

  @Patch(':id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge alert' })
  async acknowledgeAlert(@Param('id') id: string) {
    return this.alertsService.acknowledgeAlert(id);
  }

  @Patch(':id/resolve')
  @ApiOperation({ summary: 'Resolve alert' })
  async resolveAlert(@Param('id') id: string) {
    return this.alertsService.resolveAlert(id);
  }
}
