import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'

const initialTasks = [
  {
    id: 1,
    title: 'Prepare Dockerfiles',
    completed: false,
    createdAt: '2026-12-29T10:00:00Z',
  },
]

function jsonResponse(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('loads tasks from the API and adds a new task', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url, options = {}) => {
        const method = options.method || 'GET'
        if (url === '/api/tasks' && method === 'GET') {
          return jsonResponse(initialTasks)
        }
        if (url === '/api/tasks' && method === 'POST') {
          const { title } = JSON.parse(options.body)
          return jsonResponse(
            {
              id: 2,
              title,
              completed: false,
              createdAt: '2026-12-29T11:00:00Z',
            },
            201,
          )
        }
        return jsonResponse({ message: 'Not found' }, 404)
      }),
    )

    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByText('Prepare Dockerfiles')).toBeInTheDocument()

    await user.type(
      screen.getByLabelText(/new task/i),
      'Push images to Docker Hub',
    )
    await user.click(screen.getByRole('button', { name: /add task/i }))

    expect(
      await screen.findByText('Push images to Docker Hub'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/new task/i)).toHaveValue('')
    expect(fetch).toHaveBeenCalledWith(
      '/api/tasks',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows an error when the API is unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => jsonResponse({ message: 'Backend is unavailable' }, 503)),
    )

    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Backend is unavailable',
    )
  })
})
