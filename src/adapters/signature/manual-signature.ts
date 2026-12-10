import type {
  SignatureRequestInput,
  SignatureService,
  SignatureVerificationResult,
} from '../interfaces';

export class ManualSignatureService implements SignatureService {
  readonly provider = 'manual' as const;

  async verifySignature(input: SignatureRequestInput): Promise<SignatureVerificationResult> {
    if (!input.artifactSha256 || input.artifactSha256.length !== 64) {
      return {
        provider: 'manual',
        verified: false,
        signedAt: new Date(),
      };
    }
    return {
      provider: 'manual',
      verified: true,
      signedAt: new Date(),
      externalRef: `wet-ink:${input.artifactSha256.slice(0, 12)}`,
    };
  }
}
