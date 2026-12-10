import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../lib/security';

const prisma = new PrismaClient();

const DEFAULT_SEED_EMAILS = new Set([
  'mentor.itdt@gsi.co.id',
  'hc.admin@gsi.co.id',
  'intern.mbkm@gsi.co.id',
]);

async function runAudit() {
  const users = await prisma.user.findMany({
    select: { email: true, role: true, isActive: true, createdAt: true },
    orderBy: [{ role: 'asc' }, { email: 'asc' }],
  });

  console.log(`DERBY User Security Audit (${users.length} total accounts):`);
  let activeSeeds = 0;
  for (const u of users) {
    const isSeed = DEFAULT_SEED_EMAILS.has(u.email.toLowerCase());
    if (isSeed && u.isActive) activeSeeds += 1;
    const tag = isSeed ? '[SEED]' : '[USER]';
    console.log(`- ${tag} ${u.email} | role=${u.role} | active=${u.isActive}`);
  }

  if (activeSeeds > 0) {
    console.log(
      `\nAudit notice: ${activeSeeds} active default seed account(s) detected. Rotate or deactivate before production go-live:`
    );
    console.log('  npm run prod:harden-users -- --email <user@gsi.co.id> --rotate');
    console.log('  npm run prod:harden-users -- --email <user@gsi.co.id> --deactivate');
  } else {
    console.log('\nAudit clean: 0 active default seed accounts.');
  }
}

async function main() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf('--email');
  const email = emailIdx >= 0 ? args[emailIdx + 1]?.toLowerCase() : undefined;

  if (!email) {
    await runAudit();
    return;
  }

  if (args.includes('--deactivate')) {
    const user = await prisma.user.update({
      where: { email },
      data: { isActive: false },
    });
    await prisma.auditEvent.create({
      data: {
        actorId: user.id,
        action: 'USER_DEACTIVATED_CLI',
        entityType: 'User',
        entityId: user.id,
      },
    });
    console.log(`Deactivated user ${user.email}.`);
  } else if (args.includes('--rotate')) {
    const newPassword = crypto.randomBytes(24).toString('base64url');
    const { passwordHash, pwdSig } = hashPassword(newPassword);
    const user = await prisma.user.update({
      where: { email },
      data: { passwordHash, pwdSig },
    });
    await prisma.auditEvent.create({
      data: {
        actorId: user.id,
        action: 'USER_PASSWORD_ROTATED_CLI',
        entityType: 'User',
        entityId: user.id,
      },
    });
    console.log(`Rotated password & pwdSig for ${user.email}. New temporary secret: ${newPassword}`);
  } else {
    console.error('Specify --deactivate or --rotate when providing --email.');
    process.exit(1);
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });
