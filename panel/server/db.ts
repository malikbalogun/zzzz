// db.ts — database connection (not used in file-based storage mode)
// Wrapped to avoid crashing if DATABASE_URL is not configured.
let pool: any = null;
let db: any = null;

try {
    if (process.env.DATABASE_URL) {
        const { Pool, neonConfig } = require('@neondatabase/serverless');
        const { drizzle } = require('drizzle-orm/neon-serverless');
        const ws = require('ws');
        const schema = require('@shared/schema');
        neonConfig.webSocketConstructor = ws;
        pool = new Pool({ connectionString: process.env.DATABASE_URL });
        db = drizzle({ client: pool, schema });
    }
} catch (err) {
    // DATABASE_URL not set — running in file-based mode, db not needed
}

export { pool, db };
