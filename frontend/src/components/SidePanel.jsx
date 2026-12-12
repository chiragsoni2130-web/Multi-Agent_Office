import { useState } from 'react'
import ChatTab from './ChatTab'
import TasksTab from './TasksTab'

function SidePanel() {
  const [activeTab, setActiveTab] = useState('tasks')

  return (
    <div className="side-panel">
      <div className="tabs" data-active={activeTab}>
        <button
          className={activeTab === 'tasks' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('tasks')}
        >
          Tasks
        </button>
        <button
          className={activeTab === 'chat' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('chat')}
        >
          Chat
        </button>
      </div>

      <div className="panel-body">
        {activeTab === 'tasks' && <TasksTab />}
        {activeTab === 'chat' && <ChatTab />}
      </div>
    </div>
  )
}

export default SidePanel