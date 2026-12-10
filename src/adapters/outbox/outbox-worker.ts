import { prisma } from '@/lib/prisma';
import { getPrestonBaseUrl, getRahmaBaseUrl, signBridgeRequest } from '@/lib/bridge';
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

  private resolveTargetUrl(targetSystem: TriadSystem, eventType: string): string | undefined {
    if (eventType === 'derby.handover.verified') {
      return `${getPrestonBaseUrl()}/api/v1/bridge/clearance`;
    }
    if (eventType === 'derby.kpi.monthly_snapshot') {
      return `${getRahmaBaseUrl()}/api/v1/bridge/kpi-sync`;
    }
    return targetSystem === 'PRESTON'
      ? process.env.PRESTON_WEBHOOK_URL
      : process.env.RAHMA_WEBHOOK_URL;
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
      const targetUrl = this.resolveTargetUrl(evt.targetSystem, evt.eventType);

      try {
        if (targetUrl) {
          const rawBody = JSON.stringify({
            id: evt.id,
            eventType: evt.eventType,
            payload: evt.payloadJson,
          });
          const bridgeHeaders = signBridgeRequest(rawBody, evt.id, 'DERBY');

          const res = await fetch(targetUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...bridgeHeaders,
            },
            body: rawBody,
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
