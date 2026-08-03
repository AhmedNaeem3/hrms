import type { Metadata } from "next";

import { CreateEmployeeForm } from "@/components/people/CreateEmployeeForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canManageEmployees } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Add employee",
};

export default async function NewEmployeePage() {
  await requirePermission(canManageEmployees);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Add employee" description="Create a new employee record for your organization." />
      <CreateEmployeeForm />
    </div>
  );
}
