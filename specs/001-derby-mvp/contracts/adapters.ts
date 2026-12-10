// Bi-Mode Hexagonal Adapter Interfaces (src/adapters/interfaces.ts)
// Core domain services depend only on these contracts, never concrete SDKs.

export type CohortTrack = 'GSI_REGULER' | 'MBKM' | 'KEMNAKER';
export type TriadSystem = 'PRESTON' | 'RAHMA';

export interface UploadArtifactInput {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  handoverPacketId: string;
}

export interface StoredArtifactResult {
  storageKey: string;
  storageProvider: 'local' | 'sharepoint';
  sizeBytes: number;
  sha256Checksum: string;
}

/**
 * StorageAdapter:
 * - LocalStorageAdapter (/app/storage, 10 MB cap, MIME whitelist, %PDF- magic-byte check)
 * - SharePointStorageAdapter (Microsoft Graph API when STORAGE_PROVIDER=sharepoint)
 */
export interface StorageAdapter {
  readonly provider: 'local' | 'sharepoint';
  putArtifact(input: UploadArtifactInput): Promise<StoredArtifactResult>;
  getArtifactStream(storageKey: string): Promise<ReadableStream<Uint8Array>>;
  deleteArtifact(storageKey: string): Promise<void>;
}

export interface SignatureRequestInput {
  handoverPacketId: string;
  signerUserId: string;
  artifactSha256: string;
}

export interface SignatureVerificationResult {
  provider: 'manual' | 'privy';
  verified: boolean;
  signedAt: Date;
  externalRef?: string;
}

/**
 * SignatureService:
 * - ManualSignatureService (wet-ink PDF upload + SHA-256 checksum)
 * - PrivySignatureService (when SIGNATURE_PROVIDER=privy)
 */
export interface SignatureService {
  readonly provider: 'manual' | 'privy';
  verifySignature(input: SignatureRequestInput): Promise<SignatureVerificationResult>;
}

export interface OutboxDispatchSummary {
  processed: number;
  delivered: number;
  failed: number;
}

/**
 * OutboxWorkerService:
 * Processes pending rows in outbox_events asynchronously for PRESTON & RAHMA.
 */
export interface OutboxWorkerService {
  enqueue(targetSystem: TriadSystem, eventType: string, payload: Record<string, unknown>): Promise<string>;
  processPendingBatch(limit?: number): Promise<OutboxDispatchSummary>;
}

export interface ComplianceRequirements {
  track: CohortTrack;
  requiredPlaybookCategories: Array<'STACK_PORTS' | 'HCGA_WORKFLOW' | 'SECURITY_ACCESS'>;
  handoverLeadDays: number;
  requiresWetInkOrDigitalSignOff: boolean;
}

/**
 * ComplianceRouterService:
 * Routes onboarding & exit-handover policies across GSI_REGULER, MBKM, and KEMNAKER.
 */
export interface ComplianceRouterService {
  resolvePolicy(track: CohortTrack): ComplianceRequirements;
}
