"use client";

import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { Button } from "@/components/ui/button";

export function PageHeader({
  title,
  subtitle,
  icon,
  color,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: string;
  color?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border pb-5">
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ background: color ? `${color}1a` : "var(--muted)", color: color || "var(--muted-foreground)" }}
          >
            <Icon name={icon} className="h-5 w-5" />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  icon,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  icon?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("life-section rounded-2xl border border-border bg-card p-4 sm:p-5", className)}>
      {title && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight">
            {icon && <Icon name={icon} className="h-4 w-4 text-muted-foreground" />}
            {title}
          </h3>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function EmptyState({
  icon = "Circle",
  title,
  description,
  action,
}: {
  icon?: string;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 py-16 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/50">
        <Icon name={icon} className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{description}</p>}
      {action && (
        <Button size="sm" className="mt-4" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

export function StatPill({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string | number;
  color?: string;
  icon?: string;
}) {
  return (
    <div className="life-section flex min-h-20 items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3 sm:px-4">
      {icon && (
        <span
          className="flex h-8 w-8 items-center justify-center rounded-lg"
          style={{ background: color ? `${color}1a` : "var(--muted)", color: color || "var(--muted-foreground)" }}
        >
          <Icon name={icon} className="h-4 w-4" />
        </span>
      )}
      <div>
        <div className="text-2xl font-semibold leading-none tracking-tight tabular-nums">{value}</div>
        <div className="mt-1 text-xs font-medium text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
