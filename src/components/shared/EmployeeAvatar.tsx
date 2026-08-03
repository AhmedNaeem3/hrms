import type { EmployeeAvatarProps } from "@/types/ui";

const sizeClasses: Record<NonNullable<EmployeeAvatarProps["size"]>, string> = {
  sm: "h-8 w-8 text-caption",
  md: "h-11 w-11 text-body-sm",
  lg: "h-16 w-16 text-heading-5",
};

export function EmployeeAvatar({
  avatarUrl,
  firstName,
  lastName,
  size = "md",
  className,
}: EmployeeAvatarProps) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  const sizeClass = sizeClasses[size];

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-uploaded photo, not an optimizable static asset
      <img
        src={avatarUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className={`${sizeClass} flex-shrink-0 rounded-full object-cover${className ? ` ${className}` : ""}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} flex flex-shrink-0 items-center justify-center rounded-full bg-surface-soft font-semibold text-steel${
        className ? ` ${className}` : ""
      }`}
    >
      {initials}
    </span>
  );
}
