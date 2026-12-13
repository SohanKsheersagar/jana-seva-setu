import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { seedSampleApplications } from "../src/lib/seedData";

const prisma = new PrismaClient();

async function main() {
  await seedSampleApplications(prisma, { reset: false });
  const count = await prisma.application.count();
  console.log(`Seeded database successfully. Applications count: ${count}`);
}

main()
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
