import app from "./app";
import { prisma } from "./app/lib/prisma";
import { envVars } from "./app/config/env";
import { seedSuperAdmin } from "./app/scripts/seedSuperAdmin";

const PORT = envVars.PORT

async function main() {
    try {
        await prisma.$connect()
        console.log('Connect to the database successfully');

        await seedSuperAdmin();
        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        })
    } catch (error) {
        console.error('An error occurred:', error);
        await prisma.$disconnect()
        process.exit(1)
    }
}

main();