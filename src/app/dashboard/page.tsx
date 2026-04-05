"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import type { Task, TaskStatus, User } from "@/types";
import { authApi, refreshAccessToken, taskApi } from "@/lib/api";
import { clearAuthStorage, getAccessToken, getStoredUser } from "@/lib/storage";

type StatusFilter = "ALL" | TaskStatus;

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const completedCount = tasks.filter((task) => task.status === "COMPLETED").length;
  const pendingCount = tasks.length - completedCount;

  useEffect(() => {
    const init = async () => {
      const storedUser = getStoredUser();
      setUser(storedUser);

      if (getAccessToken()) {
        setLoading(false);
        return;
      }

      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        clearAuthStorage();
        router.replace("/login");
        return;
      }
      setLoading(false);
    };

    void init();
  }, [router]);

  const query = useMemo(
    () => ({
      page,
      limit: 6,
      search,
      status,
    }),
    [page, search, status],
  );

  useEffect(() => {
    if (loading) return;

    const loadTasks = async () => {
      setSaving(true);
      try {
        const response = await taskApi.list(query);
        setTasks(response.data);
        setTotalPages(response.meta.totalPages);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not fetch tasks";
        toast.error(message);
      } finally {
        setSaving(false);
      }
    };

    void loadTasks();
  }, [query, loading]);

  useEffect(() => {
    if (!tasks.length) {
      setActiveTaskId(null);
      setEditTitle("");
      setEditDescription("");
      return;
    }

    const exists =
      activeTaskId !== null && tasks.some((task) => task.id === activeTaskId);
    const nextId = exists ? activeTaskId : tasks[0].id;
    setActiveTaskId(nextId);
    const selected = tasks.find((task) => task.id === nextId) ?? tasks[0];
    setEditTitle(selected.title);
    setEditDescription(selected.description ?? "");
  }, [tasks, activeTaskId]);

  const runSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const createTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setCreating(true);
    try {
      await taskApi.create({
        title: newTitle,
        description: newDescription || undefined,
      });
      setNewTitle("");
      setNewDescription("");
      toast.success("Task created");
      setPage(1);
      setSearch("");
      setSearchInput("");
      const refreshed = await taskApi.list({
        page: 1,
        limit: 6,
        status,
        search: "",
      });
      setTasks(refreshed.data);
      setTotalPages(refreshed.meta.totalPages);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not create task";
      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  const saveEdit = async (taskId: number) => {
    try {
      await taskApi.update(taskId, {
        title: editTitle,
        description: editDescription || null,
      });
      toast.success("Task updated");
      const refreshed = await taskApi.list(query);
      setTasks(refreshed.data);
      setTotalPages(refreshed.meta.totalPages);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not update task";
      toast.error(message);
    }
  };

  const deleteTask = async (taskId: number) => {
    try {
      await taskApi.remove(taskId);
      toast.success("Task deleted");
      const refreshed = await taskApi.list(query);
      setTasks(refreshed.data);
      setTotalPages(refreshed.meta.totalPages);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not delete task";
      toast.error(message);
    }
  };

  const toggleTask = async (taskId: number) => {
    try {
      await taskApi.toggle(taskId);
      toast.success("Status updated");
      const refreshed = await taskApi.list(query);
      setTasks(refreshed.data);
      setTotalPages(refreshed.meta.totalPages);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not toggle task";
      toast.error(message);
    }
  };

  const onLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuthStorage();
      router.replace("/login");
    }
  };

  if (loading) {
    return (
      <main className="nebx-shell">
        <p className="nebx-loading">Loading tasks...</p>
      </main>
    );
  }

  const activeTask = tasks.find((task) => task.id === activeTaskId) ?? null;

  return (
    <main className="nebx-shell">
      <header className="nebx-topbar">
        <div className="nebx-brand">
          <span className="nebx-brand-icon">▣</span>
          <strong>TASK DASHBOARD</strong>
          <small>Assessment Scope</small>
        </div>
        <div className="nebx-actions">
          <form onSubmit={runSearch} className="nebx-search">
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by title"
            />
          </form>
          <div className="nebx-avatar-wrap">
            <span>{user?.name?.slice(0, 1).toUpperCase() || "U"}</span>
          </div>
          <button type="button" className="ghost-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <section className="nebx-main">
        <div className="nebx-grid">
          <article className="nebx-title-panel">
            <div>
              <p className="nebx-mono">TASKS FOR {user?.name?.toUpperCase() || "USER"}</p>
              <input
                value={activeTask ? editTitle : newTitle}
                onChange={(event) =>
                  activeTask ? setEditTitle(event.target.value) : setNewTitle(event.target.value)
                }
                placeholder={activeTask ? "Edit selected task title" : "New task title"}
              />
            </div>
            <div className="nebx-title-actions">
              {activeTask ? (
                <button type="button" onClick={() => void saveEdit(activeTask.id)}>
                  Save Changes
                </button>
              ) : (
                <button type="button" onClick={() => document.getElementById("create-task-form")?.scrollIntoView({ behavior: "smooth" })}>
                  Add Task
                </button>
              )}
            </div>
          </article>

          <article className="nebx-editor-panel">
            <div className="nebx-panel-head">
              <p>{activeTask ? "Edit Description" : "New Task Description"}</p>
            </div>
            <textarea
              value={activeTask ? editDescription : newDescription}
              onChange={(event) =>
                activeTask
                  ? setEditDescription(event.target.value)
                  : setNewDescription(event.target.value)
              }
              placeholder={activeTask ? "Update task description" : "Add an optional description"}
            />
            <div className="nebx-panel-foot">
              <span>{activeTask ? "Editing selected task" : "Create a new task"}</span>
              <span>{saving ? "Syncing..." : "Ready"}</span>
            </div>
          </article>

          <aside className="nebx-meta-panel">
            <p className="nebx-meta-title">Task Summary</p>
            <div className="nebx-meta-item">
              <span>{tasks.length}</span>
              <small>Total Tasks</small>
            </div>
            <div className="nebx-priority">
              <span>{pendingCount} Pending / {completedCount} Completed</span>
            </div>
          </aside>

          <section className="nebx-vision-panel" id="create-task-form">
            <div className="nebx-panel-head">
              <p>Task List</p>
              <div className="nebx-filters">
                <button
                  type="button"
                  className={status === "ALL" ? "active" : ""}
                  onClick={() => {
                    setPage(1);
                    setStatus("ALL");
                  }}
                >
                  All
                </button>
                <button
                  type="button"
                  className={status === "PENDING" ? "active" : ""}
                  onClick={() => {
                    setPage(1);
                    setStatus("PENDING");
                  }}
                >
                  Pending
                </button>
                <button
                  type="button"
                  className={status === "COMPLETED" ? "active" : ""}
                  onClick={() => {
                    setPage(1);
                    setStatus("COMPLETED");
                  }}
                >
                  Completed
                </button>
              </div>
            </div>

            <form className="nebx-create" onSubmit={createTask}>
              <input
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="New task title"
                required
                maxLength={120}
              />
              <input
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                placeholder="Description (optional)"
                maxLength={600}
              />
              <button type="submit" disabled={creating}>
                {creating ? "Adding..." : "Add"}
              </button>
            </form>

            <div className="nebx-task-strip">
              {tasks.map((task) => (
                <article
                  key={task.id}
                  className={`nebx-task-chip ${activeTaskId === task.id ? "active" : ""} ${
                    task.status === "COMPLETED" ? "is-done" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="nebx-task-main"
                    onClick={() => {
                      setActiveTaskId(task.id);
                      setEditTitle(task.title);
                      setEditDescription(task.description ?? "");
                    }}
                  >
                    <h3>{task.title}</h3>
                    <p>{task.description || "No description"}</p>
                  </button>
                  <div className="nebx-task-actions">
                    <button type="button" onClick={() => void toggleTask(task.id)}>
                      {task.status === "COMPLETED" ? "↺" : "✓"}
                    </button>
                    <button
                      type="button"
                      className="nebx-edit-btn"
                      onClick={() => {
                        setActiveTaskId(task.id);
                        setEditTitle(task.title);
                        setEditDescription(task.description ?? "");
                      }}
                    >
                      Edit Task
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => void deleteTask(task.id)}
                    >
                      ✕
                    </button>
                  </div>
                </article>
              ))}
              {!saving && tasks.length === 0 ? (
                <p className="nebx-empty">No tasks found.</p>
              ) : null}
            </div>

            <div className="pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
