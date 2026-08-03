import { Check } from "lucide-react";
import type { ReactNode } from "react";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "PeopleCore HR";

const heroFeatures = [
  "Employee directory, time off, and attendance in one place",
  "Role-based access so every team only sees what's theirs",
  "Reports and audit logs built in from day one",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-surface">
      <div className="hidden w-full max-w-md shrink-0 flex-col justify-center gap-8 bg-forest-900 px-12 py-12 lg:flex">
        <span className="text-heading-5 text-on-dark">{appName}</span>
        <div className="flex flex-col gap-3">
          <h2 className="text-heading-3 text-on-dark">Run HR with confidence.</h2>
          <p className="text-body-md text-on-dark-muted">
            One home for your people, time off, attendance, and onboarding — built for teams that are growing fast.
          </p>
        </div>
        <ul className="flex flex-col gap-3">
          {heroFeatures.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-body-sm text-on-dark-muted">
              <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-green" />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
