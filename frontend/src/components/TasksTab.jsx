import { useEffect, useRef } from 'react'
import { useOffice } from '../context/OfficeContext'
import AddTaskForm from './AddTaskForm'

function TasksTab() {
  const { tasks } = useOffice()
  const listRef = useRef(null)

  // Parent tasks, oldest first, so the newest sits at the bottom
  const parents = tasks
    .filter((t) => t.parentId === null)
    .sort((a, b) => a.id - b.id)

  // Scroll only the list (never the page) when a task arrives or the tab opens
  useEffect(() => {
    const list = listRef.current
    if (list) {
      list.scrollTop = list.scrollHeight
    }
  }, [parents.length])

  return (
    <div className="tab-content">
      <div className="scroll-area" ref={listRef}>
        {parents.length === 0 && <p className="empty">No tasks yet</p>}

        {parents.map((parent) => {
          // This parent's subtasks, in the order they were created
          const subtasks = tasks
            .filter((t) => t.parentId === parent.id)
            .sort((a, b) => a.id - b.id)

          return (
            <div key={parent.id} className={`task status-${parent.status}`}>
              <h4>{parent.title}</h4>
              <span>{parent.status}</span>

              {parent.result && <p className="task-result">{parent.result}</p>}

              {subtasks.map((sub) => (
                <div key={sub.id} className={`subtask status-${sub.status}`}>
                  <strong>{sub.title}</strong> ({sub.specialty}) <span>{sub.status}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <AddTaskForm />
    </div>
  )
}

export default TasksTab