import './env';
import bcrypt from 'bcryptjs';
import { createPrismaClient } from './db';

async function main(): Promise<void> {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password ||
      password.length < 16 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Set an admin email and a strong password (16+ characters, at most 72 UTF-8 bytes).');
  }
  const prisma = createPrismaClient();
  try {
    if (await prisma.adminUser.findUnique({ where: { email } })) {
      throw new Error('Admin account already exists; it was not changed.');
    }
    await prisma.adminUser.create({
      data: { email, displayName: 'RateIt Admin', role: 'admin', passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log('Admin account created. No merchant data was written.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Admin setup failed.');
  process.exitCode = 1;
});
