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

const createUserInputSchema = z.object({
  orgName: z.string().trim().min(1, "Organization name is required"),
  adminEmail: z.string().trim().toLowerCase().pipe(z.email()),
  adminPassword: z.string().min(8, "Password must be at least 8 characters"),
});

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function promptHidden(query: string): Promise<string> {
  const stdin = process.stdin;

  if (!stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return rl.question(query).finally(() => rl.close());
  }

  return new Promise((resolve) => {
    process.stdout.write(query);
    let value = "";

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const onData = (char: string) => {
      const code = char.charCodeAt(0);
      const isEnter = code === 10 || code === 13;
      const isCtrlD = code === 4;
      const isCtrlC = code === 3;
      const isBackspace = code === 127 || code === 8;

      if (isEnter || isCtrlD) {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
        return;
      }

      if (isCtrlC) {
        process.stdout.write("\n");
        process.exit(1);
      }

      if (isBackspace) {
        value = value.slice(0, -1);
        return;
      }

      value += char;
    };

    stdin.on("data", onData);
  });
}

async function promptForCreateUserInput() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    const orgName = await rl.question("Organization name: ");
    const adminEmail = await rl.question("Admin email: ");
    const adminPassword = await promptHidden("Admin password (min 8 chars): ");

    return { orgName, adminEmail, adminPassword };
  } finally {
    rl.close();
  }
}

async function main() {
  const raw = await promptForCreateUserInput();
  const parsed = createUserInputSchema.safeParse(raw);

  if (!parsed.success) {
    console.error("Invalid input:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  const { orgName, adminEmail, adminPassword } = parsed.data;

  const admin = createClient<Database>(
    connectionEnv.NEXT_PUBLIC_SUPABASE_URL,
    connectionEnv.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const { data: existingOrg } = await admin
    .from("organizations")
    .select("id")
    .eq("name", orgName)
    .maybeSingle();

  if (existingOrg) {
    console.log(`Organization "${orgName}" already exists (${existingOrg.id}). Skipping.`);
    return;
  }

  const { data: userResult, error: userError } = await admin.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
  });

  if (userError || !userResult.user) {
    throw new Error(`Failed to create admin auth user: ${userError?.message}`);
  }

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name: orgName, slug: slugify(orgName) })
    .select("id")
    .single();

  if (orgError || !org) {
    throw new Error(`Failed to create organization: ${orgError?.message}`);
  }

  const { error: profileError } = await admin
    .from("user_profiles")
    .insert({ id: userResult.user.id, display_name: adminEmail });

  if (profileError) {
    throw new Error(`Failed to create user profile: ${profileError.message}`);
  }

  const { error: membershipError } = await admin.from("organization_memberships").insert({
    organization_id: org.id,
    user_id: userResult.user.id,
    role: "ADMIN",
    status: "ACTIVE",
  });

  if (membershipError) {
    throw new Error(`Failed to create membership: ${membershipError.message}`);
  }

  console.log(`Done: organization "${orgName}" (${org.id}), admin ${adminEmail}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
