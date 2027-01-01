"use client";

import { useLifeOS } from "@/store/life-os";
import { useStats, useItems, useProjects, useReviews, useCalendar, useUpdateItem } from "@/lib/hooks";
import { Icon } from "../icon";
import { PageHeader, SectionCard, StatPill, EmptyState } from "../layout";
import { ItemCard } from "../item-card";
import { MoodCheckIn } from "../mood-check-in";
import { OnThisDay } from "../on-this-day";
import { FollowUpDue } from "../follow-up-due";
import { ReadingTracker } from "../reading-tracker";
import { IntelligencePanel } from "../intelligence-panel";
import { PersonalMetrics } from "../personal-metrics";
import { NextStudyLesson } from "../next-study-lesson";
import { pickStudyProject } from "@/lib/study/next-lesson.mjs";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DOMAINS, ITEM_TYPE_MAP } from "@/lib/constants";
import { fmtDate, smartDate } from "@/lib/dates";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function DashboardView() {
  const { setView, openItemDetail, openProject, openItemEditor, setQuickCaptureOpen } = useLifeOS();
  const { data: stats, isLoading } = useStats();
  const { data: todayData, isLoading: tasksLoading } = useItems({ type: "task", status: "active" });
  const { data: projData, isLoading: projectsLoading } = useProjects();
  const { data: reviewData, isLoading: reviewsLoading } = useReviews();

  const today = new Date();

  const tasks = todayData?.items || [];
  const tasksToday = tasks.filter((t) => {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate);
    return d.toDateString() === today.toDateString();
  });
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const overdue = tasks.filter((t) => t.dueDate && new Date(t.dueDate) < dayStart && t.status !== "done");
  const upcoming = tasks
    .filter((t) => t.dueDate && new Date(t.dueDate) >= tomorrow)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const studyProject = pickStudyProject(projData?.projects);
  const projects = (projData?.projects || []).filter((p) => p.status === "active").slice(0, 4);
  const lastReview = reviewData?.reviews?.[0];
  const reviewAge = lastReview ? Math.floor((today.getTime() - new Date(lastReview.date).getTime()) / 86400000) : 999;

  if (isLoading || tasksLoading || projectsLoading || reviewsLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        {/* Hero skeleton */}
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent p-6">
          <div className="space-y-2">
            <div className="skeleton h-4 w-28 rounded" />
            <div className="skeleton h-9 w-72 max-w-full rounded-lg" />
            <div className="skeleton h-4 w-44 rounded" />
          </div>
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        {/* Stat pills skeleton */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5">
              <div className="skeleton h-8 w-8 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton h-5 w-10 rounded" />
                <div className="skeleton h-2.5 w-16 rounded" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main column skeleton */}
          <div className="space-y-6 lg:col-span-2">
            {/* Today's focus skeleton */}
            <div className="rounded-2xl border border-border/60 bg-card/50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="skeleton h-4 w-4 rounded" />
                  <div className="skeleton h-4 w-24 rounded" />
                </div>
                <div className="skeleton h-8 w-24 rounded-md" />
              </div>
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="relative flex items-start gap-3 rounded-xl border border-border/60 bg-card/60 p-3">
                    <div className="skeleton absolute bottom-3 left-0 top-3 w-1 rounded-full" />
                    <div className="skeleton ml-1.5 h-5 w-5 shrink-0 rounded-md" />
                    <div className="flex-1 space-y-1.5">
                      <div className="skeleton h-4 w-2/3 rounded" />
                      <div className="skeleton h-3 w-2/5 rounded" />
                    </div>
                    <div className="skeleton h-5 w-12 rounded-md" />
                  </div>
                ))}
              </div>
            </div>

            {/* Active threads skeleton */}
            <div className="rounded-2xl border border-border/60 bg-card/50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="skeleton h-4 w-4 rounded" />
                  <div className="skeleton h-4 w-28 rounded" />
                </div>
                <div className="skeleton h-8 w-16 rounded-md" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-xl border border-border/40 p-4">
                    <div className="flex items-center gap-2">
                      <div className="skeleton h-3 w-3 rounded-full" />
                      <div className="skeleton h-4 w-2/3 rounded" />
                    </div>
                    <div className="skeleton mt-2 h-3 w-full rounded" />
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between">
                        <div className="skeleton h-2.5 w-12 rounded" />
                        <div className="skeleton h-2.5 w-8 rounded" />
                      </div>
                      <div className="skeleton h-1.5 w-full rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Habits and life balance skeleton */}
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 2 }).map((_, cardIndex) => (
                <div key={cardIndex} className="rounded-2xl border border-border/60 bg-card/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="skeleton h-4 w-4 rounded" />
                    <div className="skeleton h-4 w-24 rounded" />
                  </div>
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, rowIndex) => (
                      <div key={rowIndex} className="space-y-1.5">
                        <div className="flex justify-between gap-3">
                          <div className="skeleton h-3 w-20 rounded" />
                          <div className="skeleton h-3 w-7 rounded" />
                        </div>
                        <div className="skeleton h-1.5 w-full rounded-full" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right sidebar skeleton */}
          <div className="space-y-4">
            {["h-52", "h-32", "h-24", "h-40", "h-28"].map((height, i) => (
              <div key={i} className="rounded-2xl border border-border/60 bg-card/50 p-4">
                <div className="mb-4 flex items-center gap-2">
                  <div className="skeleton h-4 w-4 rounded" />
                  <div className="skeleton h-4 w-24 rounded" />
                </div>
                <div className={`space-y-2 ${height}`}>
                  <div className="skeleton h-3 w-full rounded" />
                  <div className="skeleton h-3 w-3/4 rounded" />
                  {i === 0 && (
                    <div className="flex justify-between pt-3">
                      {Array.from({ length: 5 }).map((_, j) => <div key={j} className="skeleton h-8 w-8 rounded-full" />)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DayHero due={tasksToday.length} overdue={overdue.length} completed={stats?.completedToday ?? 0} />
      {studyProject && <NextStudyLesson projectId={studyProject.id} />}
      <DailyTimeline />

      {/* Stat pills */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button onClick={() => setView("inbox")} className="rounded-2xl text-left transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-primary">
          <StatPill label="In inbox" value={stats?.inboxCount ?? "—"} color="#f59e0b" icon="Inbox" />
        </button>
        <button onClick={() => setView("calendar")} className="rounded-2xl text-left transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-primary">
          <StatPill label="Due today" value={stats?.tasksToday ?? "—"} color="#10b981" icon="CalendarClock" />
        </button>
        <button onClick={() => setView("calendar")} className="rounded-2xl text-left transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-primary">
          <StatPill label="Overdue" value={stats?.tasksOverdue ?? "—"} color="#f43f5e" icon="AlertTriangle" />
        </button>
        <button onClick={() => setView("projects")} className="rounded-2xl text-left transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-primary">
          <StatPill label="Active projects" value={stats?.activeProjects ?? "—"} color="#06b6d4" icon="FolderKanban" />
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's focus — main column */}
        <div className="space-y-6 lg:col-span-2">
          <SectionCard
            title="Today's focus"
            icon="Target"
            action={
              <Button variant="ghost" size="sm" onClick={() => openItemEditor({ type: "task" })}>
                <Icon name="Plus" className="mr-1 h-3.5 w-3.5" /> Add task
              </Button>
            }
          >
            {tasksToday.length === 0 && overdue.length === 0 && upcoming.length === 0 ? (
              <EmptyState
                icon="Coffee"
                title="Nothing scheduled today"
                description="A clear calendar is a gift. Capture a thought or plan something meaningful."
                action={{ label: "Quick Capture", onClick: () => setQuickCaptureOpen(true) }}
              />
            ) : (
              <div className="space-y-4">
                {overdue.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-500">Overdue</p>
                    <div className="space-y-2">
                      {overdue.slice(0, 4).map((t) => (
                        <ItemCard key={t.id} item={t} showProject onClick={() => openItemDetail(t.id)} />
                      ))}
                    </div>
                  </div>
                )}
                {tasksToday.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-500">Today</p>
                    <div className="space-y-2">
                      {tasksToday.map((t) => (
                        <ItemCard key={t.id} item={t} showProject onClick={() => openItemDetail(t.id)} />
                      ))}
                    </div>
                  </div>
                )}
                {upcoming.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Coming up</p>
                    <div className="space-y-2">
                      {upcoming.map((t) => (
                        <ItemCard key={t.id} item={t} showProject onClick={() => openItemDetail(t.id)} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </SectionCard>

          {/* Active projects */}
          <SectionCard
            title="Active threads"
            icon="FolderKanban"
            action={<Button variant="ghost" size="sm" onClick={() => setView("projects")}>View all</Button>}
          >
            {projects.length === 0 ? (
              <EmptyState icon="FolderPlus" title="No active projects" description="Create a thread to unify related tasks, notes, and journal entries." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => openProject(p.id)}
                    className="group rounded-xl border border-border/60 p-4 text-left transition-all hover:border-border hover:shadow-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                      <span className="flex-1 truncate text-sm font-semibold">{p.name}</span>
                      <Icon name="ArrowUpRight" className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{p.description || "No description"}</p>
                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{p.taskDone}/{p.taskTotal || p.itemCount} done</span>
                        <span>{p.progress}%</span>
                      </div>
                      <Progress value={p.progress} className="h-1.5" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Bottom row: Life balance + Habits side by side */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Habits */}
            {stats?.habitStats && stats.habitStats.length > 0 && (
              <SectionCard title="Habits this week" icon="Repeat">
                <div className="space-y-2.5">
                  {stats.habitStats.slice(0, 4).map((h: any) => (
                    <div key={h.id}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="truncate font-medium">{h.title}</span>
                        <span className="ml-2 flex-shrink-0 text-muted-foreground">{h.doneThisWeek}/7</span>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: 7 }).map((_, i) => (
                          <div
                            key={i}
                            className="h-2 flex-1 rounded-full"
                            style={{ background: i < h.doneThisWeek ? "#10b981" : "var(--muted)" }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Life balance */}
            <SectionCard title="Life balance" icon="Scale">
              <div className="space-y-1.5">
                {DOMAINS.map((d) => {
                  const count = stats?.byDomain?.find((b: any) => b.domain === d.key)?.count || 0;
                  const max = Math.max(1, ...(stats?.byDomain?.map((b: any) => b.count) || [1]));
                  return (
                    <div key={d.key} className="flex items-center gap-2">
                      <span className="w-16 truncate text-[10px] text-muted-foreground">{d.short}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${(count / max) * 100}%`, background: d.color }}
                        />
                      </div>
                      <span className="w-5 text-right text-[10px] tabular-nums text-muted-foreground">{count}</span>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          </div>
        </div>

        {/* Right sidebar — quick actions and reminders */}
        <div className="space-y-4">
          {/* Mood check-in */}
          <MoodCheckIn />

          {/* Review prompt */}
          <SectionCard title="Reflection" icon="NotebookPen" className="bg-accent/30">
            {reviewAge > 1 ? (
              <div>
                <p className="text-sm">
                  {reviewAge > 7
                    ? "It's been a while since you reflected. Take a moment to close the loop on your week."
                    : `Your last ${lastReview?.type || "daily"} review was ${reviewAge} days ago.`}
                </p>
                <Button size="sm" className="mt-3" onClick={() => setView("reviews")}>
                  <Icon name="NotebookPen" className="mr-1 h-3.5 w-3.5" /> Start reflection
                </Button>
              </div>
            ) : (
              <div>
                <p className="text-sm">You reflected {reviewAge === 0 ? "today" : "yesterday"}. Beautiful.</p>
                {lastReview?.wins && (
                  <p className="mt-2 rounded-lg bg-background/60 p-2 text-xs italic text-muted-foreground">
                    “{lastReview.wins}”
                  </p>
                )}
              </div>
            )}
          </SectionCard>

          {/* Week finance */}
          {stats?.week && (stats.week.income > 0 || stats.week.expense > 0) && (
            <SectionCard title="This week" icon="Wallet">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-emerald-500/10 p-2.5">
                  <p className="text-[9px] uppercase tracking-wide text-emerald-600">Income</p>
                  <p className="mt-0.5 text-base font-bold text-emerald-600">{stats.week.income.toLocaleString()} MAD</p>
                </div>
                <div className="rounded-lg bg-rose-500/10 p-2.5">
                  <p className="text-[9px] uppercase tracking-wide text-rose-500">Expenses</p>
                  <p className="mt-0.5 text-base font-bold text-rose-500">{stats.week.expense.toLocaleString()} MAD</p>
                </div>
              </div>
            </SectionCard>
          )}

          {/* Follow-up reminders */}
          <FollowUpDue />

          {/* On this day */}
          <OnThisDay />

          {/* Reading list */}
          <ReadingTracker />
        </div>
      </div>
      <div className="space-y-4" aria-label="Insights and tracking">
        <IntelligencePanel />
        {stats?.habitStats?.length > 0 && <HabitConstellation habits={stats.habitStats} />}
        <PersonalMetrics />
      </div>
    </div>
  );
}


// Time-of-day artwork is original and follows Casablanca's clock, irrespective of device timezone.
const ZONE = "Africa/Casablanca";
const localDay = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  return ["year","month","day"].map(type => parts.find(p => p.type === type)?.value).join("-");
};
function localHour(d: Date) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hour: "2-digit", hourCycle: "h23" }).format(d));
}
function localMinute(d: Date) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, minute: "2-digit" }).formatToParts(d).find(p => p.type === "minute")?.value ?? 0);
}
function useDayClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function DayHero({ due, overdue, completed, name = "Kereez", onNavigate }: { due: number; overdue: number; completed: number; name?: string; onNavigate?: (view: "study" | "focus" | "agenda") => void }) {
  const now = useDayClock();
  const { setView } = useLifeOS();
  const navigate = onNavigate ?? setView;
  const hour = now ? localHour(now) : 12;
  const mode = hour < 6 || hour >= 20 ? "night" : hour < 9 ? "dawn" : hour >= 17 ? "dusk" : "day";
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return <section className="life-sky" data-sky={mode}>
    <div className="life-sky-art" aria-hidden="true">
      <div className="life-orb" />
      <div className="life-ridge life-ridge-back" />
      <div className="life-ridge life-ridge-front" />
      <div className="life-stars" />
    </div>
    <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="max-w-xl">
        <p className="text-xs font-semibold tracking-wide text-white/80">{now ? new Intl.DateTimeFormat("en-GB", {timeZone:ZONE, weekday:"long", day:"numeric", month:"long"}).format(now) : "Today"} · Tangier</p>
        <h1 className="mt-2 font-serif text-3xl font-normal leading-tight tracking-tight sm:text-4xl">{greeting}, {name}.</h1>
        <p className="mt-2 text-sm text-white/90">{due ? due + " tasks on your list today." : "No tasks due today."}{overdue ? " " + overdue + " overdue." : ""}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => navigate("study")} className="life-hero-button"><Icon name="BookOpen" className="h-4 w-4" /> Study</button>
          <button onClick={() => navigate("focus")} className="life-hero-button"><Icon name="Zap" className="h-4 w-4" /> Focus</button>
          <button onClick={() => navigate("agenda")} className="life-hero-button"><Icon name="CalendarDays" className="h-4 w-4" /> Agenda</button>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-4 self-start rounded-xl border border-white/20 bg-black/40 px-4 py-3 sm:self-auto">
        <div><p className="text-xs text-white/80">Completed today</p><p className="mt-1 text-3xl font-semibold tabular-nums">{completed}</p></div>
        <div className="h-10 w-px bg-white/20" />
        <div><p className="text-xs text-white/80">Local time</p><p className="mt-1 text-xl font-semibold tabular-nums">{now ? new Intl.DateTimeFormat("en-GB",{timeZone:ZONE,hour:"2-digit",minute:"2-digit"}).format(now) : "—"}</p></div>
      </div>
    </div>
  </section>;
}
type TimelineItem = { id: string; title: string; type: string; status: string; scheduledAt?: string | null; startDate?: string | null; dueDate?: string | null; project?: { color?: string } | null };
function DailyTimeline() {
  const now = useDayClock();
  const date = localDay(now ?? new Date());
  // Wider query range avoids UTC bucket errors in the API; select by Casablanca day below.
  const from = new Date(date + "T00:00:00Z"); from.setUTCDate(from.getUTCDate() - 1);
  const to = new Date(date + "T00:00:00Z"); to.setUTCDate(to.getUTCDate() + 2);
  const { data, isLoading, isError } = useCalendar({from:from.toISOString(),to:to.toISOString()});
  const { openItemDetail, setView } = useLifeOS();
  const update = useUpdateItem();
  const [dragging, setDragging] = useState<string | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const items = ((data?.items ?? []) as TimelineItem[]).filter(i => ["task","event","milestone"].includes(i.type) && i.status !== "archived");
  const rows = items.flatMap(item => {
    const value = [item.scheduledAt,item.startDate,item.dueDate].find(s => s && localDay(new Date(s)) === date);
    if (!value) return [];
    const d = new Date(value);
    return [{ item, d, hour:localHour(d), minute:localMinute(d), movable: value === item.scheduledAt && item.status === "active" }];
  }).sort((a,b) => +a.d - +b.d);
  const first = Math.min(8, ...rows.map(r=>r.hour), now?localHour(now):8);
  const last = Math.max(20, ...rows.map(r=>r.hour), now?localHour(now):20);
  const timelineScroll = useRef<HTMLDivElement>(null);
  const positionedDate = useRef<string | null>(null);
  // Start near the current hour once per day; later clock ticks never override user scrolling.
  useEffect(() => {
    if (!now || isLoading || isError || positionedDate.current === date) return;
    const element = timelineScroll.current;
    const hour = element?.querySelector<HTMLElement>('[data-current-hour="true"]');
    if (!element || !hour) return;
    element.scrollLeft += hour.getBoundingClientRect().left - element.getBoundingClientRect().left;
    positionedDate.current = date;
  }, [now, isLoading, isError, date]);

  async function reschedule(id: string, hour: number, minute = 0) {
    const row = rows.find(r => r.item.id === id && r.movable);
    if (!row || update.isPending || hour < 0 || hour > 23 || minute < 0 || minute > 59) return;
    const next = new Date(+row.d + ((hour-row.hour)*60 + minute-row.minute)*60000);
    if (localDay(next) !== date) return;
    if (+next === +row.d) return;
    try { await update.mutateAsync({id,scheduledAt:next.toISOString()}); toast.success("Time block updated"); }
    catch { toast.error("Could not reschedule. Nothing has changed."); }
  }
  return <SectionCard title="Your day" icon="CalendarRange" action={<Button variant="ghost" size="sm" onClick={()=>setView("agenda")}>Week view <Icon name="ArrowUpRight" className="ml-1 h-4 w-4"/></Button>}>
    {isLoading || !now ? <div className="skeleton h-24 rounded-xl" /> : isError ? <p className="text-sm text-muted-foreground">Calendar could not be loaded.</p> : <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{rows.length} scheduled item{rows.length === 1 ? "" : "s"} · Casablanca time</span>
        <span>Drag timed blocks to reschedule · click to open</span>
      </div>
      <div ref={timelineScroll} className="overflow-x-auto pb-2" aria-label="Today’s hourly agenda">
        <div className="flex min-w-max gap-1.5">
          {Array.from({length:last-first+1},(_,index)=>first+index).map(hour => <div key={hour} data-current-hour={!!now && hour === localHour(now)} onDragOver={e=>{if(dragging){e.preventDefault();setTarget(hour);}}} onDragLeave={()=>setTarget(null)} onDrop={e=>{e.preventDefault();if(dragging)void reschedule(dragging,hour);setDragging(null);setTarget(null);}} className={"life-time-slot " + (target===hour?"life-drop-target ":"") + (now && hour===localHour(now)?"life-current-hour":"")}>
            <div className="mb-2 flex items-center gap-1 text-[11px] font-semibold tabular-nums text-muted-foreground">{String(hour).padStart(2,"0")}:00{now && hour===localHour(now) && <span className="h-2 w-2 rounded-full bg-primary" title="Current hour" />}</div>
            {rows.filter(r=>r.hour===hour).map(r=>{
              const color= r.item.project?.color || ITEM_TYPE_MAP[r.item.type]?.color || "#a78bfa";
              return <div key={r.item.id} draggable={r.movable && !update.isPending} onDragStart={e=>{setDragging(r.item.id);e.dataTransfer.setData("text/plain",r.item.id);e.dataTransfer.effectAllowed="move";}} onDragEnd={()=>{setDragging(null);setTarget(null);}} className="life-time-block" style={{borderLeftColor:color}}>
                <button className="w-full break-words text-left text-xs font-semibold leading-snug" onClick={()=>openItemDetail(r.item.id)}>{r.item.title}</button>
                <div className="mt-1 text-[10px] text-muted-foreground">{String(r.hour).padStart(2,"0")}:{String(r.minute).padStart(2,"0")}{r.movable?" · timed":" · fixed"}</div>
                {r.movable && <div className="mt-1 flex gap-1">{[-30,30].map(delta=>{const total=r.hour*60+r.minute+delta;return <button key={delta} disabled={update.isPending||total<0||total>=1440} aria-label={delta<0?"Move "+r.item.title+" 30 minutes earlier":"Move "+r.item.title+" 30 minutes later"} className="min-h-8 min-w-9 rounded-md border px-1.5 py-1 text-xs hover:bg-muted disabled:opacity-40" onClick={()=>void reschedule(r.item.id,Math.floor(total/60),total%60)}>{delta<0?"−30":"＋30"}</button>;})}</div>}
              </div>;
            })}
          </div>)}
        </div>
      </div>
      {!rows.length && <p className="mt-2 text-sm text-muted-foreground">No time blocks for today. Add an item in the calendar.</p>}
    </>}
  </SectionCard>;
}
export function HabitConstellation({ habits, onViewHabits }: { habits: { id: string; title: string; doneThisWeek: number }[]; onViewHabits?: () => void }) {
  const { setView } = useLifeOS();
  return <SectionCard title="Habit constellation" icon="Sparkles" action={<Button size="sm" variant="ghost" onClick={onViewHabits ?? (()=>setView("time_action"))}>View habits</Button>}>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{habits.slice(0,6).map((h,index)=><div key={h.id} className="life-habit-tile">
      <div aria-hidden="true" className="flex h-12 items-center justify-center gap-1.5">{Array.from({length:7},(_,i)=><span key={i} className={i<h.doneThisWeek?"life-habit-star life-habit-star-on":"life-habit-star"} style={{animationDelay:(i*70+index*100)+"ms"}} />)}</div>
      <div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-medium">{h.title}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{h.doneThisWeek}/7</span></div>
    </div>)}</div>
  </SectionCard>;
}
