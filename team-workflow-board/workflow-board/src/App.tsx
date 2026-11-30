import { useEffect, useState } from "react";
import { PRIORITIES, STATUSES, type Task } from "./types";
import { useTasks, useTaskFilters, useVisibleTasks } from "./hooks";
import {
  Button,
  TextInput,
  TextArea,
  Select,
  Tag,
  Card,
  Modal,
  Toast,
} from "./components/ui";
const now = () => new Date().toISOString();

type TaskEditor = { task?: Task };
function relativeTime(value: string) {
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
export default function App() {
  const { tasks, setTasks, storageError, migrated } = useTasks();
  const filters = useTaskFilters();
  const visible = useVisibleTasks(tasks, filters);
  const [editor, setEditor] = useState<TaskEditor | null>(null);
  const [toast, setToast] = useState(
    migrated ? "Older task data was migrated." : "",
  );
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const [dirty, setDirty] = useState(false);
  const [validationError, setValidationError] = useState("");
  useEffect(() => {
    if (!dirty) return;

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function closeEditor() {
    if (dirty && !window.confirm("You have unsaved changes. Discard them?"))
      return;
    setEditor(null);
    setDirty(false);
    setValidationError("");
  }
  function saveTask(form: HTMLFormElement) {
    const existingTask = editor?.task;
    const fields = new FormData(form);
    const title = String(fields.get("title") ?? "").trim();
    if (!title) {
      setValidationError("Title is required.");
      return;
    }
    const stamp = now();
    const status = STATUSES.find((option) => option === fields.get("status"));
    const priority = PRIORITIES.find((option) => option === fields.get("priority"));
    const item: Task = {
      id: existingTask?.id ?? globalThis.crypto.randomUUID(),
      title,
      description: String(fields.get("description") ?? ""),
      status: status ?? existingTask?.status ?? "Backlog",
      priority: priority ?? existingTask?.priority ?? "Medium",
      assignee: String(fields.get("assignee") ?? ""),
      tags: String(fields.get("tags") ?? "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      createdAt: existingTask?.createdAt ?? stamp,
      updatedAt: stamp,
    };
    setTasks((old) =>
      existingTask ? old.map((task) => (task.id === item.id ? item : task)) : [item, ...old],
    );
    setEditor(null);
    setDirty(false);
    setValidationError("");
    setToast("Task saved.");
  }
  return (
    <main className="app">
      <header className="top">
        <div>
          <p className="eyebrow">TEAM OPERATIONS</p>
          <h1>Workflow Board</h1>
          <p>Plan work, track ownership, and ship together.</p>
        </div>
        <Button
          onClick={() => {
            setEditor({});
            setDirty(false);
          }}
        >
          + New task
        </Button>
      </header>
      <section className="filters">
        <TextInput
          label="Search tasks"
          placeholder="Search title or description"
          value={filters.search}
          onChange={filters.setSearch}
        />
        <Select
          label="Priority"
          options={["All priorities", ...PRIORITIES]}
          value={filters.priority || "All priorities"}
          onChange={(priority) =>
            filters.setPriority(priority === "All priorities" ? "" : priority)
          }
        />
        <Select
          label="Sort by"
          options={["updated", "created", "priority"]}
          value={filters.sort}
          onChange={filters.setSort}
        />
      </section>
      <fieldset className="status-filter">
        <legend>Filter by status</legend>
        {STATUSES.map((status) => (
          <label key={status}>
            <input
              type="checkbox"
              checked={filters.statuses.includes(status)}
              onChange={(e) =>
                filters.setStatuses((old) =>
                  e.target.checked
                    ? [...old, status]
                    : old.filter((x) => x !== status),
                )
              }
            />
            {status}
          </label>
        ))}
      </fieldset>
      <section className="board">
        {STATUSES.map((status) => {
          const list = visible.filter((t) => t.status === status);
          return (
            <div className="column" key={status}>
              <div className="column-title">
                <h2>{status}</h2>
                <span>{list.length}</span>
              </div>
              {list.length === 0 ? (
                <p className="empty">No tasks here</p>
              ) : (
                list.map((t) => (
                  <Card key={t.id}>
                    <div className="task-top">
                      <Tag>{t.priority}</Tag>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditor({ task: t });
                          setDirty(false);
                        }}
                      >
                        Edit
                      </Button>
                    </div>
                    <h3>{t.title}</h3>
                    <p>{t.description}</p>
                    <div className="tags">
                      {t.tags.map((x) => (
                        <Tag key={x}>{x}</Tag>
                      ))}
                    </div>
                    <p className="meta">
                      Assigned to {t.assignee || "Unassigned"} · updated{" "}
                      {relativeTime(t.updatedAt)}
                    </p>
                    <Select
                      label="Move to"
                      options={STATUSES}
                      value={t.status}
                      onChange={(value) => {
                        const nextStatus = STATUSES.find((option) => option === value);
                        if (!nextStatus) return;
                        setTasks((old) =>
                          old.map((x) =>
                            x.id === t.id
                              ? {
                                  ...x,
                                  status: nextStatus,
                                  updatedAt: now(),
                                }
                              : x,
                          ),
                        );
                      }}
                    />
                  </Card>
                ))
              )}
            </div>
          );
        })}
      </section>
      {tasks.length === 0 && (
        <p className="empty global">
          No tasks yet. Create your first task to get started.
        </p>
      )}
      {visible.length === 0 && tasks.length > 0 && (
        <p className="empty global">No tasks match the current filters.</p>
      )}
      {editor && (
        <Modal
          title={editor.task ? "Edit task" : "Create task"}
          onClose={closeEditor}
        >
          <form
            noValidate
            onChange={() => setDirty(true)}
            onSubmit={(e) => {
              e.preventDefault();
              saveTask(e.currentTarget);
            }}
          >
            <TextInput
              label="Title"
              name="title"
              required
              defaultValue={editor.task?.title ?? ""}
              error={validationError}
            />
            <TextArea
              label="Description"
              name="description"
              rows={3}
              defaultValue={editor.task?.description ?? ""}
            />
            <Select
              label="Status"
              name="status"
              options={STATUSES}
              defaultValue={editor.task?.status ?? "Backlog"}
            />
            <Select
              label="Priority"
              name="priority"
              options={PRIORITIES}
              defaultValue={editor.task?.priority ?? "Medium"}
            />
            <TextInput
              label="Assignee"
              name="assignee"
              defaultValue={editor.task?.assignee ?? ""}
            />
            <TextInput
              label="Tags (comma-separated)"
              name="tags"
              defaultValue={editor.task?.tags.join(", ") ?? ""}
            />
            <div className="form-actions">
              <Button type="button" variant="secondary" onClick={closeEditor}>
                Cancel
              </Button>
              <Button type="submit">Save task</Button>
            </div>
          </form>
        </Modal>
      )}
      {storageError && (
        <p role="alert" className="storage-error">
          The board could not read or write browser storage. Changes may be lost when you reload.
        </p>
      )}
      {toast && <Toast message={toast} />}
      {toast && (
        <Button variant="secondary" size="sm" onClick={() => setToast("")}>
          Dismiss notification
        </Button>
      )}
    </main>
  );
}
