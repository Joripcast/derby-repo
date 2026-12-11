import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  mapCanonicalToDerbyRole,
  normalizeDivisionCode,
  type CanonicalRoleValue,
} from '@/lib/canonical-rbac';

export interface DerbySsoClaims {
  email: string;
  fullName?: string | null;
  nrp?: string | null;
  avatarUrl?: string | null;
  canonical_role?: CanonicalRoleValue;
  division_code?: string | null;
}

export async function upsertDerbyUserFromSsoClaims(claims: DerbySsoClaims) {
  const email = claims.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && !existing.isActive) {
    return { inactive: true as const, user: null };
  }

  const tokenCanonical = claims.canonical_role ?? existing?.canonicalRole ?? 'DIV_STAFF';
  const tokenDivision = normalizeDivisionCode(claims.division_code ?? existing?.divisionCode);
  const mappedRole = mapCanonicalToDerbyRole(tokenCanonical);

  let divisionId = existing?.divisionId ?? null;
  if (tokenDivision) {
    const div = await prisma.division.findUnique({
      where: { code: tokenDivision },
      select: { id: true },
    });
    if (div) divisionId = div.id;
  }

  const nextName =
    claims.fullName?.trim() || existing?.name || email.split('@')[0] || 'User';
  const nextNrp =
    claims.nrp !== undefined ? claims.nrp || null : (existing?.nrp ?? null);
  const nextAvatar =
    claims.avatarUrl !== undefined
      ? claims.avatarUrl || null
      : (existing?.avatarUrl ?? null);

  if (existing) {
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: nextName,
        nrp: nextNrp,
        avatarUrl: nextAvatar,
        ...(claims.avatarUrl !== undefined ? { avatarBytes: null, avatarMime: null } : {}),
        role: mappedRole,
        canonicalRole: tokenCanonical,
        divisionCode: tokenDivision,
        ...(divisionId ? { divisionId } : {}),
      },
    });
    return { inactive: false as const, user: updated };
  }

  const randomPassword = crypto.randomBytes(24).toString('hex');
  const passwordHash = `sso:${crypto.createHash('sha256').update(randomPassword).digest('hex')}`;
  const pwdSig = crypto.createHash('sha256').update(passwordHash).digest('hex').slice(0, 16);

  const created = await prisma.user.create({
    data: {
      email,
      name: nextName,
      nrp: nextNrp,
      avatarUrl: nextAvatar,
      passwordHash,
      pwdSig,
      role: mappedRole,
      canonicalRole: tokenCanonical,
      divisionCode: tokenDivision,
      divisionId,
      isActive: true,
    },
  });
  return { inactive: false as const, user: created };
}
