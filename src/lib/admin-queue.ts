export type AdminItem = {
  id: string;
  domainId: string | null;
  title: string;
  type: string;
  status: string;
  priority?: number;
  dueDate?: string | null;
  scheduledAt?: string | null;
  metadata?: Record<string, unknown> | null;
};

export function adminLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function adminDate(item: AdminItem) {
  return [item.dueDate, item.scheduledAt].find(date => !!date && Number.isFinite(Date.parse(date))) || null;
}

export function getAdminDesk(items: AdminItem[], domainId: string, now = new Date()) {
  const active = items.filter(item => item.domainId === domainId && item.status === "active");
  const tasks = active.filter(item => item.type === "task").sort((a, b) => {
    const x = adminDate(a), y = adminDate(b);
    return (x ? Date.parse(x) : Number.POSITIVE_INFINITY) -
      (y ? Date.parse(y) : Number.POSITIVE_INFINITY) || (b.priority ?? 0) - (a.priority ?? 0);
  });
  const next = tasks.filter(item => item.metadata?.adminStage !== "waiting");
  const waiting = tasks.filter(item => item.metadata?.adminStage === "waiting");
  const references = active.filter(item => ["document", "bookmark", "note"].includes(item.type))
    .sort((a, b) => Number(b.metadata?.adminPinned === true) - Number(a.metadata?.adminPinned === true));
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 8);
  const dates = tasks.flatMap(item => {
    const date = adminDate(item);
    return date ? [Date.parse(date)] : [];
  });
  return {
    next, waiting, references,
    overdue: dates.filter(t => t < start.getTime()).length,
    dueSoon: dates.filter(t => t >= start.getTime() && t < end.getTime()).length,
  };
}
