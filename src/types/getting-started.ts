export interface GettingStartedStep {
  key: "company_profile" | "departments" | "locations" | "job_titles" | "leave_types" | "invite_team";
  label: string;
  description: string;
  href: string;
  complete: boolean;
}

export interface GettingStartedStatus {
  steps: GettingStartedStep[];
  completedCount: number;
  totalCount: number;
  isComplete: boolean;
  isDismissed: boolean;
}
