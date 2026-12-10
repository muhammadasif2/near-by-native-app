import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/server/crypto.js';
import { categories, config, sampleBusinesses } from './seed-data.mjs';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  for (const [sortOrder, category] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: { ...category, sortOrder },
      update: { ...category, sortOrder },
    });
  }

  for (const entry of config) {
    await prisma.appConfig.upsert({ where: { key: entry.key }, create: entry, update: {} });
  }

  const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_SAMPLE_DATA } = process.env;
  if (SEED_ADMIN_EMAIL && SEED_ADMIN_PASSWORD) {
    if (SEED_ADMIN_PASSWORD.length < 10) throw new Error('SEED_ADMIN_PASSWORD needs 10+ characters.');
    const email = SEED_ADMIN_EMAIL.toLowerCase();
    // An existing account is left untouched so re-seeding cannot reset a password.
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: await hashPassword(SEED_ADMIN_PASSWORD),
        role: 'SUPER_ADMIN',
        emailVerifiedAt: new Date(),
        profile: { create: { displayName: 'Administrator' } },
      },
    });
  }

  // Clearly labelled test listings, for development only.
  if (SEED_SAMPLE_DATA === 'true') {
    for (const { category, latitude, longitude, ...business } of sampleBusinesses) {
      if (await prisma.business.findFirst({ where: { name: business.name } })) continue;
      const { id } = await prisma.category.findUniqueOrThrow({ where: { slug: category } });
      await prisma.business.create({
        data: {
          ...business,
          categoryId: id,
          timezone: 'Asia/Karachi',
          location: { create: { latitude, longitude, address: 'Sample address', city: 'Lahore', country: 'Pakistan' } },
          hours: { create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, opensAt: 540, closesAt: 1320 })) },
        },
      });
    }
  }
  console.log(`Seeded ${categories.length} categories.`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
