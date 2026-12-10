import { z } from 'zod';

const phaseSchema = z.coerce.number().int().min(1).max(3).default(1);

export type RolloutPhase = 1 | 2 | 3;

export function getRolloutPhase(): RolloutPhase {
  const parsed = phaseSchema.safeParse(process.env.APP_ROLLOUT_PHASE ?? 1);
  return (parsed.success ? parsed.data : 1) as RolloutPhase;
}

export function isPhaseEnabled(requiredPhase: RolloutPhase): boolean {
  return getRolloutPhase() >= requiredPhase;
}

export function getSessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'FATAL: SESSION_SECRET must be set and at least 32 characters long (64 recommended).'
    );
  }
  return new TextEncoder().encode(secret);
}
