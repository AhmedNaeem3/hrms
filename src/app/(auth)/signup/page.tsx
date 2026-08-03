import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignupRequestForm } from "@/components/auth/SignupRequestForm";
import { getCurrentUser } from "@/lib/auth/get-current-user";

export const metadata: Metadata = {
  title: "Request a workspace",
};

export default async function SignupPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return <SignupRequestForm />;
}
