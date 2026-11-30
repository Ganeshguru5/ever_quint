# Team Workflow Board

A React and TypeScript board for tracking tasks from Backlog through Done. The app runs in the browser and uses its own UI components and CSS.

## Run

Use Node.js 20+.

```sh
npm install
npm run dev
npm test
npm run build
```

## Try the board

1. Create a task with a title, priority and assignee. Use the task card's **Move to** dropdown to change its status.
2. Filter the board by status or priority, or search the title and description. Refresh the page to check that the URL restores your filters.
3. Edit a task and press Escape before saving. The board asks whether to discard your changes. Leaving the page with unsaved changes can also trigger the browser's warning.

## Architecture

React hooks manage task data and filters. The app stores tasks in browser storage and keeps the view settings in the URL. See [ARCHITECTURE.md](ARCHITECTURE.md) for the component structure and storage format.

## Migration demo

> **Warning:** This demo replaces the saved tasks for the current site. Use a fresh browser profile or a separate test session.

Run this in the browser's developer console.

```js
localStorage.setItem(
  "workflow-board",
  JSON.stringify({
    schemaVersion: 1,
    tasks: [{ id: "legacy-1", title: "Legacy task", status: "Backlog" }],
  }),
);
location.reload();
```

The board should display a migration notice and show the legacy task with default fields such as Medium priority.

## Authorship and AI assistance

I wrote the original documentation, including `ARCHITECTURE.md`, and used Claude to correct grammatical errors in the documentation.

## Limitations and submission status

- Tasks are saved in the current browser. A copied URL restores filters on the recipient's board using that browser's own tasks.
- If browser storage fails, the app shows a warning. Changes held in memory can be lost on reload.
- Relative timestamps update when React renders the board.
- A measured React DevTools profile and a related fix are still pending. The assignment also asks for a Git history that reflects the work actually done. The 3–5 minute walkthrough is optional.
