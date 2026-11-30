import { STATUSES, type Task } from "./types";
const KEY = "workflow-board";

interface LoadedTasks {
  tasks: Task[];
  migrated: boolean;
  error: boolean;
}

interface StoredTask {
  id: string;
  title: string;
  status: string;
  description?: string;
  priority?: string;
  assignee?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface StoredBoard {
  schemaVersion: number;
  tasks: StoredTask[];
}

export function loadTasks(): LoadedTasks {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { tasks: [], migrated: false, error: false };
    const parsed: StoredBoard | StoredTask[] | null = JSON.parse(raw);
    const isTaskList = Array.isArray(parsed);
    const version = isTaskList ? 1 : parsed?.schemaVersion;
    const items: StoredTask[] | undefined = isTaskList ? parsed : parsed?.tasks;
    if ((version !== 1 && version !== 2) || !Array.isArray(items))
      throw new Error("Invalid schema");
    const tasks = items.map((t): Task => {
      if (!t || typeof t !== "object") throw new Error("Invalid task");
      const status = STATUSES.find((option) => option === t.status);
      if (
        typeof t.id !== "string" ||
        typeof t.title !== "string" ||
        !status
      )
        throw new Error("Invalid task");
      const stamp = new Date().toISOString();
      return {
        id: t.id,
        title: t.title,
        status,
        description: typeof t.description === "string" ? t.description : "",
        priority:
          t.priority === "High" || t.priority === "Low" ? t.priority : "Medium",
        assignee: typeof t.assignee === "string" ? t.assignee : "",
        tags: Array.isArray(t.tags)
          ? t.tags.filter((x) => typeof x === "string")
          : [],
        createdAt: typeof t.createdAt === "string" ? t.createdAt : stamp,
        updatedAt: typeof t.updatedAt === "string" ? t.updatedAt : stamp,
      };
    });
    return { tasks, migrated: version === 1, error: false };
  } catch {
    return { tasks: [], migrated: false, error: true };
  }
}
export function saveTasks(tasks: Task[]) {
  localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 2, tasks }));
}
