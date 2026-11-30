import { useEffect, useMemo, useState } from "react";
import { PRIORITIES, STATUSES, type Status, type Task } from "./types";
import { loadTasks, saveTasks } from "./storage";

interface TaskFilters {
  search: string;
  priority: string;
  statuses: Status[];
  sort: string;
}

export function useTasks() {
  const [initial] = useState(() => loadTasks());
  const [tasks, setTasks] = useState(initial.tasks);
  const [migrated] = useState(initial.migrated);
  const [storageError, setStorageError] = useState(initial.error);
  useEffect(() => {
    if (initial.error && tasks === initial.tasks) return;
    try {
      saveTasks(tasks);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [tasks, initial]);
  return { tasks, setTasks, storageError, migrated };
}
export function useTaskFilters() {
  const [search, setSearch] = useState(
    () => new URLSearchParams(location.search).get("q") ?? "",
  );
  const [priority, setPriority] = useState(
    () => new URLSearchParams(location.search).get("priority") ?? "",
  );
  const [statuses, setStatuses] = useState(() => {
    const values = new URLSearchParams(location.search).getAll("status");
    const statuses: Status[] = [];
    values.forEach((value) => {
      const status = STATUSES.find((option) => option === value);
      if (status) statuses.push(status);
    });
    return statuses;
  });
  const [sort, setSort] = useState(
    () => new URLSearchParams(location.search).get("sort") ?? "updated",
  );
  useEffect(() => {
    const q = new URLSearchParams();
    if (search) q.set("q", search);
    if (priority) q.set("priority", priority);
    statuses.forEach((s) => q.append("status", s));
    if (sort !== "updated") q.set("sort", sort);
    history.replaceState(
      null,
      "",
      q.toString() ? `${location.pathname}?${q}` : location.pathname,
    );
  }, [search, priority, statuses, sort]);
  return {
    search,
    setSearch,
    priority,
    setPriority,
    statuses,
    setStatuses,
    sort,
    setSort,
  };
}
export function useVisibleTasks(tasks: Task[], filters: TaskFilters) {
  return useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            (!filters.search ||
              `${t.title} ${t.description}`
                .toLowerCase()
                .includes(filters.search.toLowerCase())) &&
            (!filters.priority || t.priority === filters.priority) &&
            (!filters.statuses.length || filters.statuses.includes(t.status)),
        )
        .sort((a, b) =>
          filters.sort === "created"
            ? b.createdAt.localeCompare(a.createdAt)
            : filters.sort === "priority"
              ? PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority)
              : b.updatedAt.localeCompare(a.updatedAt),
        ),
    [tasks, filters.search, filters.priority, filters.statuses, filters.sort],
  );
}
