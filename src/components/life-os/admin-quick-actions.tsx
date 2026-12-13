"use client";

import { type ReactNode } from "react";
import { useUpdateItem } from "@/lib/hooks";
import { adminDate, adminLink, getAdminDesk, type AdminItem } from "@/lib/admin-queue";
import { smartDate, dateColor } from "@/lib/dates";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "./icon";

export function AdminQuickActions({ domainId, items, loading }: {
  domainId: string;
  items: AdminItem[];
  loading: boolean;
}) {
  const { openItemDetail, openItemEditor } = useLifeOS();
  const update = useUpdateItem();
  const { next, waiting, references, overdue, dueSoon } = getAdminDesk(items, domainId);

  function move(item: AdminItem, stage: "next" | "waiting") {
    update.mutate({ id: item.id, metadata: { ...item.metadata, adminStage: stage } }, {
      onSuccess: () => notify.success(stage === "waiting" ? "Moved to Waiting on" : "Moved to Next up"),
      onError: () => notify.error("Couldn’t move this item. Try again."),
    });
  }

  function lane(rows: AdminItem[], queued: boolean) {
    if (!rows.length) {
      return <p className="p-3 text-sm text-muted-foreground">{queued
        ? "Nothing waiting. Use Wait on a task when someone else has the next move."
        : "Nothing in the queue. Add an action when something needs doing."}</p>;
    }
    return rows.slice(0, 6).map(item => {
      const due = adminDate(item);
      return (
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border/50 bg-background/55 p-2.5" key={item.id}>
          <button type="button" className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => openItemDetail(item.id)}>
            <span className="block break-words text-sm font-medium">{item.title}</span>
            {due && <span className={cn("text-xs", dateColor(due))}>{smartDate(due)}</span>}
          </button>
          <Button variant="ghost" size="sm" disabled={update.isPending}
            aria-label={queued ? `Resume ${item.title}` : `Move ${item.title} to waiting`}
            className="shrink-0 text-xs" onClick={() => move(item, queued ? "next" : "waiting")}>
            {queued ? "Resume" : "Wait"}
          </Button>
        </div>
      );
    });
  }

  return (
    <section className="space-y-4" aria-label="Admin dashboard" aria-busy={loading}>
      <div className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-500/12 via-card to-cyan-500/8 p-5 sm:p-7">
        <span className="pointer-events-none absolute -right-12 -top-28 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300">
              <Icon name="PanelsTopLeft" className="h-4 w-4" /> Admin desk
            </div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Keep the loose ends in one place.</h2>
            <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">Paperwork, follow-ups and references, separate from your study queue.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => openItemEditor({ type: "task", domainId })}>
              <Icon name="Plus" /> Add action
            </Button>
            <Button variant="outline" size="sm" onClick={() => openItemEditor({ type: "bookmark", domainId })}>
              <Icon name="Bookmark" /> Add link
            </Button>
          </div>
        </div>
        <dl className="relative mt-5 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <Stat label="Next up" value={loading ? null : next.length} />
          <Stat label="Due in 7 days" value={loading ? null : dueSoon} />
          <Stat label="Overdue" value={loading ? null : overdue} warn={overdue > 0} />
          <Stat label="Waiting on" value={loading ? null : waiting.length} />
        </dl>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Next up" icon="ListTodo" color="text-violet-700 dark:text-violet-300"
          count={next.length} hint="Dated actions first.">
          {loading ? <Loading /> : lane(next, false)}
        </Panel>
        <Panel title="Waiting on" icon="Hourglass" color="text-amber-700 dark:text-amber-300"
          count={waiting.length} hint="Keep track of replies and handoffs.">
          {loading ? <Loading /> : lane(waiting, true)}
        </Panel>
      </div>
      <Panel title="Quick reference" icon="FolderOpen" color="text-cyan-700 dark:text-cyan-300"
        count={references.length} hint="Open the links and notes you use most.">
        {loading ? <Loading /> : references.length ? (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {references.slice(0, 9).map(item => {
              const href = item.type === "bookmark" ? adminLink(item.metadata?.url) : null;
              const title = <><Icon name={href ? "Link2" : "FileText"} className="shrink-0 text-cyan-700 dark:text-cyan-300" />
                <span className="min-w-0 flex-1 break-words text-sm font-medium">{item.title}</span>
                <Icon name={href ? "ArrowUpRight" : "ChevronRight"} className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /></>;
              const styles = "flex min-w-0 items-center gap-2 rounded-xl border border-border/60 bg-background/55 p-3 text-left hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-primary";
              return href ? <a key={item.id} href={href} target="_blank" rel="noopener noreferrer" className={styles}>{title}</a>
                : <button key={item.id} type="button" onClick={() => openItemDetail(item.id)} className={styles}>{title}</button>;
            })}
          </div>
        ) : <p className="p-3 text-sm text-muted-foreground">Save references as bookmarks, notes or documents.</p>}
      </Panel>
    </section>
  );
}

function Stat({ label, value, warn = false }: { label: string; value: number | null; warn?: boolean }) {
  return <div className="min-w-0 rounded-xl border border-border/65 bg-background/55 px-3 py-2.5">
    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
    <dd className={cn("mt-1 text-xl font-semibold tabular-nums", warn && "text-rose-700 dark:text-rose-300")}>{value ?? "…"}</dd>
  </div>;
}

function Panel({ title, icon, color, count, hint, children }: {
  title: string; icon: string; color: string; count: number; hint: string; children: ReactNode;
}) {
  return <section className="min-w-0 rounded-2xl border border-border/65 bg-card/75 p-3 sm:p-4">
    <div className="mb-3 flex items-start gap-3 px-1">
      <span className={cn("rounded-lg bg-muted p-2", color)}><Icon name={icon} /></span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <a className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted"
        href="#admin-records" aria-label={`Browse all records, ${count} in ${title}`}>{count}</a>
    </div>
    <div className="space-y-2">{children}</div>
  </section>;
}

function Loading() {
  return <div className="skeleton h-12 rounded-xl" aria-label="Loading records" />;
}
