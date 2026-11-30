import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../src/App";
beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
});
function createTask(title: string) {
  fireEvent.click(screen.getByText("+ New task"));
  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: title },
  });
  fireEvent.click(screen.getByText("Save task"));
}
describe("Workflow Board", () => {
  it("creates a task and displays it in Backlog", () => {
    render(<App />);
    createTask("Ship feature");
    expect(screen.getByText("Ship feature")).toBeInTheDocument();
  });
  it("filters by text", () => {
    render(<App />);
    createTask("Alpha task");
    fireEvent.change(screen.getByLabelText("Search tasks"), {
      target: { value: "does-not-exist" },
    });
    expect(
      screen.getByText("No tasks match the current filters."),
    ).toBeInTheDocument();
  });
  it("filters by multiple statuses and persists them in the URL", () => {
    render(<App />);
    createTask("Status task");
    fireEvent.click(screen.getByLabelText("Backlog", { selector: "input" }));
    expect(screen.getByText("Status task")).toBeInTheDocument();
    expect(location.search).toContain("status=Backlog");
  });
  it("shows a warning when the title is blank", () => {
    render(<App />);
    createTask("   ");
    expect(screen.getByRole("alert")).toHaveTextContent("Title is required.");
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  it("warns before discarding dirty form edits", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<App />);
    fireEvent.click(screen.getByText("+ New task"));
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Unsaved" },
    });
    fireEvent.click(screen.getByText("Cancel"));
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    confirm.mockRestore();
  });
});
