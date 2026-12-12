import "dotenv/config";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { logger } from "@/lib/logger";
import sampleData from "./sample-data";

const log = logger.child({ module: "seed" });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    log.fatal("DATABASE_URL environment variable is not set");
    process.exit(1);
}

// O seed apaga todos os usuários e produtos: bloqueado em produção salvo liberação explícita.
if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_SEED !== "true") {
    log.fatal("Refusing to seed a production database (set ALLOW_PRODUCTION_SEED=true to override)");
    process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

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
