import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../lib/security';

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf('--email');
  const email = emailIdx >= 0 ? args[emailIdx + 1]?.toLowerCase() : undefined;

  if (!email) {
    console.error('Usage: npm run prod:harden-users -- --email <user@gsi.co.id> [--deactivate | --rotate]');
    process.exit(1);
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
    console.error('Specify --deactivate or --rotate.');
    process.exit(1);
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });
