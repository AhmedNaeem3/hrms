import "server-only";

export const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "HRMS";

export const PRIVATE_STORAGE_BUCKET = process.env.SUPABASE_PRIVATE_STORAGE_BUCKET ?? "hrms-private";
