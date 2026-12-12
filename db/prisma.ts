import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/lib/generated/prisma/client";
import ws from "ws";
import { logger } from "@/lib/logger";

const log = logger.child({ module: "prisma" });

neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    log.fatal("DATABASE_URL environment variable is not set");
    throw new Error("DATABASE_URL environment variable is not set");
}

function createPrismaClient() {
    const adapter = new PrismaNeon({ connectionString });

    const basePrisma = new PrismaClient({
        adapter,
        log: [
            { level: "warn", emit: "event" },
            { level: "error", emit: "event" },
        ],
    });

    basePrisma.$on("warn", (event) => {
        log.warn({ target: event.target }, event.message);
    });

    basePrisma.$on("error", (event) => {
        log.error({ target: event.target }, event.message);
    });

    log.debug("Prisma client initialized (Neon adapter)");

    return basePrisma.$extends({
        result: {
            product: {
                price: {
                    compute(product) {
                        return product.price.toString();
                    },
                },
                rating: {
                    compute(product) {
                        return product.rating.toString();
                    },
                },
            },
        },
    });
}

type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>;

const globalForPrisma = globalThis as unknown as {
    prisma?: ExtendedPrismaClient;
};

const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}

export default prisma;