import { EUserRoles } from "#@/components/auth/roles";
import { cn } from "#@/util";
import { Popover } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconGavel,
  IconPencil,
  IconShieldStar,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

type StaffRole = EUserRoles.ADMIN | EUserRoles.MOD | EUserRoles.EDITOR;

export interface UserRoleBadgeProps {
  roles?: readonly string[] | null;
  className?: string;
}

const STAFF_ROLES: readonly StaffRole[] = [
  EUserRoles.ADMIN,
  EUserRoles.MOD,
  EUserRoles.EDITOR,
];

const DROPDOWN_CLASS =
  "max-w-[min(240px,calc(100vw-24px))] border border-solid border-line bg-paper-0 p-3 text-foreground";

const ROLE_CONFIG = {
  [EUserRoles.ADMIN]: {
    icon: IconShieldStar,
    triggerClassName:
      "border-brand/40 bg-brand/[0.14] text-brand hover:bg-brand/20",
    tileClassName: "bg-brand/[0.14] text-brand",
  },
  [EUserRoles.MOD]: {
    icon: IconGavel,
    triggerClassName:
      "border-status-warning-text/40 bg-status-warning-text/[0.14] text-status-warning-text hover:bg-status-warning-text/20",
    tileClassName:
      "bg-status-warning-text/[0.14] text-status-warning-text",
  },
  [EUserRoles.EDITOR]: {
    icon: IconPencil,
    triggerClassName: "border-line bg-nav-raised text-dimmed-2 hover:bg-nav-surface",
    tileClassName: "bg-nav-raised text-dimmed-2",
  },
} satisfies Record<
  StaffRole,
  {
    icon: typeof IconShieldStar;
    triggerClassName: string;
    tileClassName: string;
  }
>;

function resolveRole(roles?: readonly string[] | null): StaffRole | null {
  if (!roles?.length) return null;
  return STAFF_ROLES.find((role) => roles.includes(role)) ?? null;
}

export function UserRoleBadge({ roles, className }: UserRoleBadgeProps) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const role = resolveRole(roles);

  if (!role) return null;

  const config = ROLE_CONFIG[role];
  const Icon = config.icon;
  const label = t(`userRoles.${role}.label`);
  const description = t(`userRoles.${role}.description`);
  const ariaLabel = t("userRoles.badge.ariaLabel", { role: label });

  const trigger = (
    <button
      type="button"
      data-testid="user-role-badge"
      data-role={role}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-solid p-0 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-focus",
        config.triggerClassName,
        className,
      )}
      onClick={() => setOpened(true)}
      onMouseEnter={() => setOpened(true)}
      onMouseLeave={() => setOpened(false)}
      onBlur={() => setOpened(false)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setOpened(true);
        } else if (event.key === "Escape") {
          setOpened(false);
        }
      }}
    >
      <Icon size={12} stroke={2.25} aria-hidden />
    </button>
  );

  const content: ReactNode = (
    <div className="flex min-w-0 items-start gap-2.5">
      <span
        className={cn(
          "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          config.tileClassName,
        )}
        aria-hidden
      >
        <Icon size={16} stroke={2.25} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] leading-5 font-semibold text-foreground">
          {label}
        </span>
        <span className="block text-[12px] leading-[17px] text-dimmed-2">
          {description}
        </span>
      </span>
    </div>
  );

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom"
      withArrow
      shadow="md"
      width={240}
      radius="md"
      withinPortal
    >
      <Popover.Target>{trigger}</Popover.Target>
      <Popover.Dropdown className={DROPDOWN_CLASS} data-testid="user-role-card">
        {content}
      </Popover.Dropdown>
    </Popover>
  );
}
