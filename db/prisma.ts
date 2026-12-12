import "server-only";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import ws from "ws";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { env } from "@/lib/env/server";
import { getLogger } from "@/lib/logger";

const log = getLogger("prisma");

neonConfig.webSocketConstructor = ws;

/** Creates the Prisma client (Neon adapter) with log forwarding and decimal → string fields. */
function createPrismaClient() {
    const adapter = new PrismaNeon({ connectionString: env.DATABASE_URL });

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

    // `price` and `rating` are `Decimal` in the database; exposed as strings to
    // keep precision when crossing the server → client boundary.
    return basePrisma.$extends({
        result: {
            product: {
                price: {
                    needs: { price: true },
                    compute(product) {
                        return product.price.toString();
                    },
                },
                rating: {
                    needs: { rating: true },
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

// Reuse a single client across HMR reloads in development.
const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!env.isProduction) {
    globalForPrisma.prisma = prisma;
}

export default prisma;
