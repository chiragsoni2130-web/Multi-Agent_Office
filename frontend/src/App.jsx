import './App.css'
import Card from './components/Card'
import SidePanel from './components/SidePanel'
import { useOffice } from './context/OfficeContext'

function App() {
  const { agents, tasks, loading, error } = useOffice()

  const manager = agents.find((a) => a.role === 'manager')
  const workers = agents.filter((a) => a.role === 'worker')
  const busy = workers.filter((w) => w.status === 'working').length

  // One card, with the subtask this agent is running right now
  function renderCard(agent) {
    const current = tasks.find(
      (t) => t.assignedToId === agent.id && t.status === 'in_progress'
    )

    return (
      <Card
        name={agent.name}
        role={agent.role}
        status={agent.status}
        currentTask={current?.title}
        image={`/characters/${agent.name.toLowerCase()}.png`}
      />
    )
  }

  // Text inside the status pill
  let pillText = `${busy} of ${workers.length} workers busy`
  if (loading) {
    pillText = 'Connecting...'
  }
  if (error) {
    pillText = `Backend problem: ${error}`
  }

  return (
    <div className="page">
      <header className="navbar">
        <div className="brand">
          <span className="logo" />
          Multi-Agent Office
        </div>
      </header>

      <div className="shell">
        <div className="hero-bar">
          <div>
            <h1 className="hero">
              Your team of <span className="accent">AI agents.</span>
            </h1>
            <p className="subtitle">
              Give the manager a task. Workers run it in parallel, and the
              manager checks every result.
            </p>
          </div>

          <div className={error ? 'pill pill-error' : 'pill'}>
            <span className="pill-dot" />
            {pillText}
          </div>
        </div>

        <div className="layout">
          <div className="diagram">
            <span className="diagram-label">THE TEAM</span>

            <div className="tree">
              {manager && <div className="tree-top">{renderCard(manager)}</div>}

              <div className="tree-row">
                {workers.map((worker) => (
                  <div className="tree-item" key={worker.id}>
                    {renderCard(worker)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <SidePanel />
        </div>
      </div>
    </div>
  )
}

export default App