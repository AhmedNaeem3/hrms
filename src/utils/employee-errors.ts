import type { PostgrestError } from "@supabase/supabase-js";

const WORK_EMAIL_CONSTRAINT = "employees_organization_id_work_email_key";
const EMPLOYEE_NUMBER_CONSTRAINT = "employees_organization_id_employee_number_key";

export function mapUniqueViolation(error: PostgrestError): Record<string, string[]> | null {
  if (error.code !== "23505") return null;

  if (error.message.includes(WORK_EMAIL_CONSTRAINT)) {
    return { workEmail: ["An employee with this work email already exists."] };
  }
  if (error.message.includes(EMPLOYEE_NUMBER_CONSTRAINT)) {
    return { employeeNumber: ["An employee with this number already exists."] };
  }
  return {};
}
