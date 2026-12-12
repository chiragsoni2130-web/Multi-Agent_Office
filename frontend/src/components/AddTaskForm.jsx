import { useState } from 'react'
import { createTask } from '../api.js'

function AddTaskForm() {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  async function handleSubmit(event) {
    // Stop the browser from reloading the page
    event.preventDefault()

    // 1. Trim the title, and stop if it's empty
    const cleanTitle = title.trim()
    if (cleanTitle === '') {
      setFormError('Title is required')
      return
    }

    // 2. Mark as sending and clear any old error
    setSubmitting(true)
    setFormError(null)

    try {
      // 3. Send the task, then empty the input
      await createTask(cleanTitle)
      setTitle('')
    } catch (err) {
      // 4. Show what went wrong
      setFormError(err.message)
    } finally {
      // 5. Always re-enable the button
      setSubmitting(false)
    }
  }

  return (
    <div className="add-task">
      <form className="pill-form" onSubmit={handleSubmit}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Describe a task"
          maxLength={200}
        />
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Sending...' : 'Add task'}
        </button>
      </form>
      {formError && <p>{formError}</p>}
    </div>
  )
}

export default AddTaskForm