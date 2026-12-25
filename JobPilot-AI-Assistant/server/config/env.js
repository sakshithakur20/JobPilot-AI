import dotenv from "dotenv";

// Secrets stay in server/.env during local development.
// Deployment platforms can inject the same variables directly.
dotenv.config({ path: [".env", "../.env"], override: false, quiet: true });
