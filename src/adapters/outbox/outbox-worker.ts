import { prisma } from '@/lib/prisma';
import type {
  OutboxDispatchSummary,
  OutboxWorkerService,
  TriadSystem,
} from '../interfaces';

export class PrismaOutboxWorkerService implements OutboxWorkerService {
  async enqueue(
    targetSystem: TriadSystem,
    eventType: string,
    payload: Record<string, unknown>
  ): Promise<string> {
    const created = await prisma.outboxEvent.create({
      data: {
        targetSystem,
        eventType,
        payloadJson: payload as object,
        status: 'PENDING',
      },
    });
    return created.id;
  }

  async processPendingBatch(limit = 25): Promise<OutboxDispatchSummary> {
    const pending = await prisma.outboxEvent.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    let delivered = 0;
    let failed = 0;

    for (const evt of pending) {
      const targetUrl =
        evt.targetSystem === 'PRESTON'
          ? process.env.PRESTON_WEBHOOK_URL
          : process.env.RAHMA_WEBHOOK_URL;

      try {
        if (targetUrl) {
          const res = await fetch(targetUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: evt.id,
              eventType: evt.eventType,
              payload: evt.payloadJson,
            }),
          });
          if (!res.ok) {
            throw new Error(`HTTP_${res.status}`);
          }
        }

        await prisma.outboxEvent.update({
          where: { id: evt.id },
          data: {
            status: 'DELIVERED',
            attempts: evt.attempts + 1,
            processedAt: new Date(),
          },
        });
        delivered += 1;
      } catch (err) {
        await prisma.outboxEvent.update({
          where: { id: evt.id },
          data: {
            status: evt.attempts + 1 >= 5 ? 'FAILED' : 'PENDING',
            attempts: evt.attempts + 1,
            lastError: err instanceof Error ? err.message : 'UNKNOWN_ERROR',
          },
        });
        failed += 1;
      }
    }

    return {
      processed: pending.length,
      delivered,
      failed,
    };
  }
}
