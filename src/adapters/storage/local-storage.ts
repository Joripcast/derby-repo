import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type {
  StorageAdapter,
  StoredArtifactResult,
  UploadArtifactInput,
} from '../interfaces';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/zip',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/markdown',
]);

export class LocalStorageAdapter implements StorageAdapter {
  readonly provider = 'local' as const;
  private readonly baseDir: string;

  constructor(baseDir = process.env.STORAGE_LOCAL_DIR ?? '/app/storage') {
    this.baseDir = path.resolve(baseDir);
  }

  async putArtifact(input: UploadArtifactInput): Promise<StoredArtifactResult> {
    if (input.buffer.byteLength > MAX_BYTES) {
      throw new Error('FILE_TOO_LARGE: Maximum allowed artifact size is 10 MB.');
    }
    if (!ALLOWED_MIMES.has(input.mimeType)) {
      throw new Error(`UNSUPPORTED_MIME: ${input.mimeType} is not in the whitelist.`);
    }
    if (input.mimeType === 'application/pdf') {
      const magic = input.buffer.subarray(0, 5).toString('ascii');
      if (magic !== '%PDF-') {
        throw new Error('INVALID_PDF_MAGIC_BYTES: File does not start with %PDF-.');
      }
    }

    const sha256Checksum = crypto.createHash('sha256').update(input.buffer).digest('hex');
    const safeName = path.basename(input.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${input.handoverPacketId}/${Date.now()}-${safeName}`;
    const fullPath = path.join(this.baseDir, storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, input.buffer);

    return {
      storageKey,
      storageProvider: 'local',
      sizeBytes: input.buffer.byteLength,
      sha256Checksum,
    };
  }

  async getArtifactStream(storageKey: string): Promise<ReadableStream<Uint8Array>> {
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new Error('PATH_TRAVERSAL_BLOCKED');
    }
    const handle = await fs.open(fullPath, 'r');
    const nodeStream = handle.createReadStream();
    return Readable.toWeb(nodeStream) as unknown as ReadableStream<Uint8Array>;
  }

  async deleteArtifact(storageKey: string): Promise<void> {
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new Error('PATH_TRAVERSAL_BLOCKED');
    }
    await fs.rm(fullPath, { force: true });
  }
}
