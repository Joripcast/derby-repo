import type { Role } from '@prisma/client';

export const CANONICAL_ROLES = [
  'SYSTEM_ADMIN',
  'EXECUTIVE_BOD',
  'HC_OFFICER',
  'DIVISION_MENTOR',
  'DIV_STAFF',
  'INTERN',
] as const;

export type CanonicalRoleValue = (typeof CANONICAL_ROLES)[number];

export const DIVISION_CODES = ['DS', 'FAT', 'HCGA', 'MKT', 'MS', 'PS', 'SCS'] as const;
const LEGACY_DIVISION_CODES = ['OPS', 'COM', 'FIN', 'ITDT'] as const;
export type DivisionCodeValue = (typeof DIVISION_CODES)[number] | (typeof LEGACY_DIVISION_CODES)[number];

export function getDerbyRolloutPhase(): number {
  const raw =
    process.env.DERBY_ROLLOUT_PHASE ?? process.env.APP_ROLLOUT_PHASE ?? '1';
  const parsed = Number.parseInt(String(raw), 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

export function isPhase4Enabled(): boolean {
  return getDerbyRolloutPhase() >= 4;
}

export function normalizeDivisionCode(
  divisionCode?: string | null
): DivisionCodeValue | null {
  if (!divisionCode) return null;
  const upper = String(divisionCode).trim().toUpperCase();
  if ((DIVISION_CODES as readonly string[]).includes(upper)) {
    return upper as DivisionCodeValue;
  }
  if ((LEGACY_DIVISION_CODES as readonly string[]).includes(upper)) {
    return upper as DivisionCodeValue;
  }
  return null;
}

export function mapCanonicalToDerbyRole(canonicalRole: CanonicalRoleValue): Role {
  switch (canonicalRole) {
    case 'SYSTEM_ADMIN':
      return 'SUPER_ADMIN';
    case 'EXECUTIVE_BOD':
      return 'BOD';
    case 'HC_OFFICER':
      return 'HC_ADMIN';
    case 'DIVISION_MENTOR':
      return 'MENTOR';
    case 'DIV_STAFF':
      return 'DIV_STAFF';
    case 'INTERN':
      return 'INTERN';
  }
}

export function mapDerbyRoleToCanonical(localRole: Role): CanonicalRoleValue {
  switch (localRole) {
    case 'SUPER_ADMIN':
      return 'SYSTEM_ADMIN';
    case 'BOD':
      return 'EXECUTIVE_BOD';
    case 'HC_ADMIN':
      return 'HC_OFFICER';
    case 'MENTOR':
      return 'DIVISION_MENTOR';
    case 'DIV_STAFF':
      return 'DIV_STAFF';
    case 'INTERN':
      return 'INTERN';
  }
}

export function getFleetRolesForCanonical(canonicalRole: CanonicalRoleValue) {
  const rahmaMap: Record<CanonicalRoleValue, string> = {
    SYSTEM_ADMIN: 'SUPER_ADMIN',
    EXECUTIVE_BOD: 'EXECUTIVE',
    HC_OFFICER: 'DIV_LEADER',
    DIVISION_MENTOR: 'MENTOR',
    DIV_STAFF: 'DIV_STAFF',
    INTERN: 'INTERN_READONLY',
  };
  const prestonMap: Record<CanonicalRoleValue, string> = {
    SYSTEM_ADMIN: 'ADMIN',
    EXECUTIVE_BOD: 'BOD',
    HC_OFFICER: 'HR_MANAGER',
    DIVISION_MENTOR: 'MENTOR',
    DIV_STAFF: 'EMPLOYEE',
    INTERN: 'INTERN',
  };
  return {
    RAHMA: rahmaMap[canonicalRole],
    PRESTON: prestonMap[canonicalRole],
    DERBY: mapCanonicalToDerbyRole(canonicalRole),
  };
}
