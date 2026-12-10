import type {
  SignatureRequestInput,
  SignatureService,
  SignatureVerificationResult,
} from '../interfaces';

export class PrivySignatureService implements SignatureService {
  readonly provider = 'privy' as const;

  async verifySignature(_input: SignatureRequestInput): Promise<SignatureVerificationResult> {
    throw new Error('PrivySignatureService requires Privy API credentials in Phase 3.');
  }
}
