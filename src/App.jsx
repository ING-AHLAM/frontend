import { useCallback, useEffect, useMemo, useState } from 'react'
import { createTask, deleteTask, getTasks, updateTask } from './api.js'

function errorMessage(error) {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

export default function App() {
  const [tasks, setTasks] = useState([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setTasks(await getTasks())
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  async function handleSubmit(event) {
    event.preventDefault()
    const cleanTitle = title.trim()

    if (!cleanTitle) {
      setError('Please enter a task title.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const created = await createTask(cleanTitle)
      setTasks((current) => [created, ...current])
      setTitle('')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(task) {
    setError('')
    try {
      const updated = await updateTask(task.id, { completed: !task.completed })
      setTasks((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function handleDelete(id) {
    setError('')
    try {
      await deleteTask(id)
      setTasks((current) => current.filter((task) => task.id !== id))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  const completedCount = useMemo(
    () => tasks.filter((task) => task.completed).length,
    [tasks],
  )

  return (
    <div className="page">
      <header className="hero">
        <p className="eyebrow">DevOps TP · CI/CD Pipeline</p>
        <h1>DevOps Task Board</h1>
        <p className="subtitle">
          React frontend, Spring Boot API and PostgreSQL database, built and
          deployed through Jenkins, Docker Hub and Docker Compose.
        </p>
        <div className="stack" aria-label="Application stack">
          <span>React + Vite</span>
          <span>Spring Boot</span>
          <span>PostgreSQL 15</span>
          <span>Docker</span>
        </div>
      </header>

      <main className="card">
        <section className="summary" aria-live="polite">
          <div>
            <p className="summary-label">Tasks</p>
            <p className="summary-value">{tasks.length}</p>
          </div>
          <div>
            <p className="summary-label">Completed</p>
            <p className="summary-value">{completedCount}</p>
          </div>
          <div>
            <p className="summary-label">Remaining</p>
            <p className="summary-value">{tasks.length - completedCount}</p>
          </div>
        </section>

        <form className="task-form" onSubmit={handleSubmit}>
          <label htmlFor="new-task">New task</label>
          <div className="task-form-row">
            <input
              id="new-task"
              name="title"
              type="text"
              maxLength={200}
              placeholder="e.g. Push the Docker image to Docker Hub"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={saving}
            />
            <button type="submit" disabled={saving}>
              {saving ? 'Adding…' : 'Add task'}
            </button>
          </div>
        </form>

        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="state-message">Loading tasks…</p>
        ) : tasks.length === 0 ? (
          <p className="state-message">
            No tasks yet. Add your first task above; it will be stored in
            PostgreSQL through the backend API.
          </p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li
                key={task.id}
                className={task.completed ? 'task completed' : 'task'}
              >
                <label className="task-check">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggle(task)}
                    aria-label={`Mark ${task.title} as ${
                      task.completed ? 'active' : 'completed'
                    }`}
                  />
                  <span>{task.title}</span>
                </label>
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => handleDelete(task.id)}
                  aria-label={`Delete ${task.title}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className="footer">
        <span>{completedCount} of {tasks.length} completed</span>
        <span>Frontend → Nginx → Backend → PostgreSQL</span>
      </footer>
    </div>
  )
}
