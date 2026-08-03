import readline from "node:readline/promises";

import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "../types/database";

loadEnvConfig(process.cwd());

const connectionEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

const connectionEnv = connectionEnvSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
});

const DEFAULT_EXPIRY_DAYS = 7;

const inputSchema = z.object({
  organizationNameHint: z.string().trim().optional(),
  emailHint: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email())
    .optional()
    .or(z.literal("").transform(() => undefined)),
  expiryDays: z.coerce.number().int().min(1).max(90),
});

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

async function promptForInput() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    const organizationNameHint = await rl.question("Intended organization name (optional, press Enter to skip): ");
    const emailHint = await rl.question("Intended admin email (optional, press Enter to skip): ");
    const expiryDaysRaw = await rl.question(`Link expires in how many days? [${DEFAULT_EXPIRY_DAYS}]: `);

    return {
      organizationNameHint,
      emailHint,
      expiryDays: expiryDaysRaw.trim() === "" ? DEFAULT_EXPIRY_DAYS : expiryDaysRaw,
    };
  } finally {
    rl.close();
  }
}

async function main() {
  const raw = await promptForInput();
  const parsed = inputSchema.safeParse(raw);

  if (!parsed.success) {
    console.error("Invalid input:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  const { organizationNameHint, emailHint, expiryDays } = parsed.data;

  const admin = createClient<Database>(
    connectionEnv.NEXT_PUBLIC_SUPABASE_URL,
    connectionEnv.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString();

  const { data: invite, error } = await admin
    .from("setup_invitations")
    .insert({
      organization_name_hint: organizationNameHint || null,
      email_hint: emailHint ?? null,
      expires_at: expiresAt,
    })
    .select("token, expires_at")
    .single();

  if (error || !invite) {
    throw new Error(`Failed to create setup invitation: ${error?.message}`);
  }

  console.log("\nSetup invite created.");
  console.log(`Expires: ${invite.expires_at}`);
  console.log(`\nShare this link with the new organization's first admin:\n`);
  console.log(`${getAppUrl()}/setup?token=${invite.token}\n`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
