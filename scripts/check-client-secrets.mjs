import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });

const staticDirectory = path.join(process.cwd(), ".next", "static");
const secretNames = [
  "GEMINI_API_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_SECRET_KEY",
  "RESEND_API_KEY",
  "UPSTASH_REDIS_REST_TOKEN",
];
const secrets = secretNames
  .map((name) => ({ name, value: process.env[name] }))
  .filter((item) => typeof item.value === "string" && item.value.length >= 12);

if (!existsSync(staticDirectory)) {
  console.error("Client bundle not found. Run `npm run build` first.");
  process.exit(1);
}

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

const files = await collectFiles(staticDirectory);
const leakedNames = new Set();

for (const file of files) {
  const content = await readFile(file);

  for (const secret of secrets) {
    if (content.includes(Buffer.from(secret.value))) {
      leakedNames.add(secret.name);
    }
  }
}

if (leakedNames.size > 0) {
  console.error(
    `Potential server secret found in client bundle: ${[...leakedNames].join(", ")}`
  );
  process.exit(1);
}

console.log(
  `Client bundle secret scan passed (${files.length} files checked; ${secrets.length} configured secret values checked).`
);
