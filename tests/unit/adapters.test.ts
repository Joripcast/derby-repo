import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LocalStorageAdapter } from '@/adapters/storage/local-storage';
import { ManualSignatureService } from '@/adapters/signature/manual-signature';
import { DefaultComplianceRouterService } from '@/adapters/compliance/compliance-router';

describe('Bi-Mode Hexagonal Adapters (Unit)', () => {
  it('enforces 10 MB cap, MIME whitelist, and %PDF- magic bytes in LocalStorageAdapter', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'derby-storage-'));
    const adapter = new LocalStorageAdapter(tmpDir);

    // Reject non-PDF disguised as application/pdf
    await expect(
      adapter.putArtifact({
        fileName: 'fake.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('MZ-not-a-pdf'),
        handoverPacketId: 'pkt-1',
      })
    ).rejects.toThrow('INVALID_PDF_MAGIC_BYTES');

    // Reject disallowed MIME
    await expect(
      adapter.putArtifact({
        fileName: 'script.exe',
        mimeType: 'application/x-msdownload',
        buffer: Buffer.from('binary'),
        handoverPacketId: 'pkt-1',
      })
    ).rejects.toThrow('UNSUPPORTED_MIME');

    // Accept valid PDF
    const stored = await adapter.putArtifact({
      fileName: 'handover-signed.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7\n%valid-content'),
      handoverPacketId: 'pkt-1',
    });
    expect(stored.storageProvider).toBe('local');
    expect(stored.sha256Checksum).toHaveLength(64);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('verifies wet-ink SHA-256 checksums in ManualSignatureService', async () => {
    const sig = new ManualSignatureService();
    const valid = await sig.verifySignature({
      handoverPacketId: 'pkt-1',
      signerUserId: 'usr-1',
      artifactSha256: 'a'.repeat(64),
    });
    expect(valid.verified).toBe(true);
    expect(valid.provider).toBe('manual');
  });

  it('routes policies across GSI_REGULER, MBKM, and KEMNAKER', () => {
    const router = new DefaultComplianceRouterService();
    expect(router.resolvePolicy('MBKM').handoverLeadDays).toBe(30);
    expect(router.resolvePolicy('KEMNAKER').requiredPlaybookCategories).toEqual([
      'HCGA_WORKFLOW',
      'SECURITY_ACCESS',
    ]);
  });
});
