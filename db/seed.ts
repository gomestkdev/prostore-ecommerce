import "dotenv/config";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { logger } from "@/lib/logger";
import sampleData from "./sample-data";

const log = logger.child({ module: "seed" });

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
    log.info("Starting database seed...");

    await prisma.$transaction([
        prisma.session.deleteMany(),
        prisma.account.deleteMany(),
        prisma.verificationToken.deleteMany(),
        prisma.user.deleteMany(),
        prisma.product.deleteMany(),
    ]);

    await prisma.$transaction([
        prisma.product.createMany({ data: sampleData.products }),
        prisma.user.createMany({ data: sampleData.user }),
    ]);

    log.info(
        {
            productsCount: sampleData.products.length,
            usersCount: sampleData.user.length,
        },
        "Database seeded successfully!"
    );
}

main()
    .catch((error) => {
        log.error({ err: error }, "Failed to seed database");
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
