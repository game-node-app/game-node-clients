import { EUserRoles } from "#@/components/auth/roles";
import { cn } from "#@/util";
import { Popover } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconGavel,
  IconPencil,
  IconShieldStar,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

type StaffRole = EUserRoles.ADMIN | EUserRoles.MOD | EUserRoles.EDITOR;

export interface UserRoleBadgeProps {
  roles?: readonly string[] | null;
  className?: string;
  tabIndex?: number;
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

const CLOSE_DELAY_MS = 120;

export function UserRoleBadge({
  roles,
  className,
  tabIndex,
}: UserRoleBadgeProps) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const role = resolveRole(roles);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!opened) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setOpened(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [opened]);

  if (!role) return null;

  const config = ROLE_CONFIG[role];
  const Icon = config.icon;
  const label = t(`userRoles.${role}.label`);
  const description = t(`userRoles.${role}.description`);
  const ariaLabel = t("userRoles.badge.ariaLabel", { role: label });

  const cancelPendingClose = () => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const open = () => {
    cancelPendingClose();
    setOpened(true);
  };

  const close = () => {
    cancelPendingClose();
    setOpened(false);
  };

  const scheduleClose = () => {
    cancelPendingClose();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setOpened(false);
    }, CLOSE_DELAY_MS);
  };

  const handleChange = (nextOpened: boolean) => {
    if (!nextOpened) cancelPendingClose();
    setOpened(nextOpened);
  };

  const trigger = (
    <button
      type="button"
      data-testid="user-role-badge"
      data-role={role}
      aria-label={ariaLabel}
      tabIndex={tabIndex}
      className={cn(
        "inline-flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-solid p-0 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-focus",
        config.triggerClassName,
        className,
      )}
      onClick={open}
      onMouseEnter={open}
      onMouseLeave={scheduleClose}
      onBlur={close}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        } else if (event.key === "Escape") {
          close();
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
      onChange={handleChange}
      position="bottom"
      withArrow
      shadow="md"
      width={240}
      radius="md"
      withinPortal
    >
      <Popover.Target>{trigger}</Popover.Target>
      <Popover.Dropdown
        className={DROPDOWN_CLASS}
        data-testid="user-role-card"
        onMouseEnter={cancelPendingClose}
        onMouseLeave={scheduleClose}
      >
        {content}
      </Popover.Dropdown>
    </Popover>
  );
}
