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

const createOwnerInputSchema = z.object({
  ownerEmail: z.string().trim().toLowerCase().pipe(z.email()),
  ownerPassword: z.string().min(8, "Password must be at least 8 characters"),
});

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

async function promptForCreateOwnerInput() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    const ownerEmail = await rl.question("Platform owner email: ");
    const ownerPassword = await promptHidden("Platform owner password (min 8 chars): ");

    return { ownerEmail, ownerPassword };
  } finally {
    rl.close();
  }
}

async function main() {
  const raw = await promptForCreateOwnerInput();
  const parsed = createOwnerInputSchema.safeParse(raw);

  if (!parsed.success) {
    console.error("Invalid input:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  const { ownerEmail, ownerPassword } = parsed.data;

  const admin = createClient<Database>(
    connectionEnv.NEXT_PUBLIC_SUPABASE_URL,
    connectionEnv.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const { data: userResult, error: userError } = await admin.auth.admin.createUser({
    email: ownerEmail,
    password: ownerPassword,
    email_confirm: true,
  });

  if (userError || !userResult.user) {
    throw new Error(`Failed to create platform owner auth user: ${userError?.message}`);
  }

  const { error: ownerError } = await admin
    .from("platform_owners")
    .insert({ id: userResult.user.id, email: ownerEmail });

  if (ownerError) {
    await admin.auth.admin.deleteUser(userResult.user.id);
    throw new Error(`Failed to create platform owner record: ${ownerError.message}`);
  }

  console.log(`Done: platform owner ${ownerEmail} can now sign in at /login and will land on /owner.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
