import { Injectable, Logger } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { PrismaService } from './prisma.service';
@Injectable()
export class DigestService {
  private readonly logger = new Logger(DigestService.name);
  private queue: Queue;
  private worker: Worker;
  constructor(private prisma: PrismaService) {
    const connection = { host: process.env.REDIS_HOST || 'localhost', port: Number(process.env.REDIS_PORT || 6379) };
    this.queue = new Queue('grocery-digest', { connection });
    this.worker = new Worker('grocery-digest', async job => {
      const householdId = job.data.householdId;
      const items = await this.prisma.item.findMany({ where: { householdId }, include: { inventory: true } });
      const alerts: string[] = [];
      for (const item of items) {
        const remaining = item.inventory.reduce((s,l) => s + Math.max(0, l.qty-l.consumedQty), 0);
        if (remaining < item.minQty) alerts.push(`${item.name}: low stock (${remaining} ${item.defaultUnit})`);
        for (const lot of item.inventory) if (lot.expiryAt && lot.expiryAt.getTime() < Date.now()+3*86400000 && lot.qty>lot.consumedQty)
          alerts.push(`${item.name}: expiry approaching (${lot.expiryAt.toISOString().slice(0,10)})`);
      }
      this.logger.log(`Daily digest for ${householdId}: ${alerts.length ? alerts.join('; ') : 'No alerts'}`);
      return { householdId, alerts };
    }, { connection });
  }
  async schedule(householdId: string) {
    await this.queue.add('daily', { householdId }, { repeat: { pattern: '0 7 * * *' }, jobId: `daily-${householdId}` });
    return { scheduled: true, householdId, schedule: 'Every day at 07:00 (Redis server timezone)' };
  }
}
