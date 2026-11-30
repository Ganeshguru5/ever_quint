# Architecture Notes

## Component hierarchy

The header, filters and columns are rendered inside `App`. The names below describe its sections and the shared components they use.

```text
App
  Header with a Button to create a task
  Filters with TextInput, Select and status checkboxes
  Board with three status columns
    Card with a priority Tag and a Select to move the task
  Modal with TextInput, TextArea, Select and Button
  Toast for save and migration notices
```

## State and data flow

`useTasks` owns task state and persists changes through the versioned localStorage adapter. `useTaskFilters` owns URL-restorable search, priority, multi-status and sort state. `useVisibleTasks` memoizes the derived filtered/sorted list. The app remains the composition/container layer; UI primitives are presentational.

## Storage migration

The current persisted shape is `{ schemaVersion: 2, tasks: [...] }`. The loader also recognizes the legacy unversioned array or version 1 envelope and maps missing description, priority, assignee, tags, and timestamps to safe defaults before writing schema version 2. The app surfaces a non-blocking migration notification. Malformed/unavailable storage falls back to an empty board; persistence errors are surfaced to the user.

## Refactor example

The initial implementation combined task persistence, URL filter parsing, and visible-list derivation in `App`. These responsibilities were extracted into `useTasks`, `useTaskFilters`, and `useVisibleTasks`. This makes the state boundaries independently testable and reduces unrelated recalculation; `useVisibleTasks` recalculates only when task data or filter inputs change.

## Performance note

`useVisibleTasks` memoizes the filtered and sorted list. Opening the editor or dismissing a toast can reuse the same list when the tasks and filters are unchanged. The React DevTools profiling session and measured fix are still pending.

## Accessibility

Form controls have associated labels. Modal uses `role="dialog"`, `aria-modal`, a labelled heading, initial focus, Escape handling, Tab focus containment, and focus restoration. Dirty edits prompt on modal dismissal and register a `beforeunload` warning for browser navigation/refresh.

## Trade-offs

- Browser storage is synchronous. Large task lists can slow down saves.
- A status dropdown moves tasks between columns.
- Relative timestamps update on render, so a label may stay the same while the board is idle.
