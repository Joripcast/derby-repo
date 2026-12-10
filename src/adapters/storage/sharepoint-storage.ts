import type {
  StorageAdapter,
  StoredArtifactResult,
  UploadArtifactInput,
} from '../interfaces';

/**
 * SharePointStorageAdapter (Microsoft Graph API) — activated in Phase 3 via STORAGE_PROVIDER=sharepoint.
 */
export class SharePointStorageAdapter implements StorageAdapter {
  readonly provider = 'sharepoint' as const;

  async putArtifact(_input: UploadArtifactInput): Promise<StoredArtifactResult> {
    throw new Error('SharePointStorageAdapter requires Microsoft Graph credentials in Phase 3.');
  }

  async getArtifactStream(_storageKey: string): Promise<ReadableStream<Uint8Array>> {
    throw new Error('SharePointStorageAdapter requires Microsoft Graph credentials in Phase 3.');
  }

  async deleteArtifact(_storageKey: string): Promise<void> {
    throw new Error('SharePointStorageAdapter requires Microsoft Graph credentials in Phase 3.');
  }
}
