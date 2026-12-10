import type {
  CohortTrack,
  ComplianceRequirements,
  ComplianceRouterService,
} from '../interfaces';

const POLICY_TABLE: Record<CohortTrack, ComplianceRequirements> = {
  GSI_REGULER: {
    track: 'GSI_REGULER',
    requiredPlaybookCategories: ['STACK_PORTS', 'HCGA_WORKFLOW', 'SECURITY_ACCESS'],
    handoverLeadDays: 30,
    requiresWetInkOrDigitalSignOff: true,
  },
  MBKM: {
    track: 'MBKM',
    requiredPlaybookCategories: ['STACK_PORTS', 'HCGA_WORKFLOW', 'SECURITY_ACCESS'],
    handoverLeadDays: 30,
    requiresWetInkOrDigitalSignOff: true,
  },
  KEMNAKER: {
    track: 'KEMNAKER',
    requiredPlaybookCategories: ['HCGA_WORKFLOW', 'SECURITY_ACCESS'],
    handoverLeadDays: 30,
    requiresWetInkOrDigitalSignOff: true,
  },
};

export class DefaultComplianceRouterService implements ComplianceRouterService {
  resolvePolicy(track: CohortTrack): ComplianceRequirements {
    return POLICY_TABLE[track];
  }
}
