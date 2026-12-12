import { useState } from 'react'
import './Card.css'

function Card({ name, role, status, currentTask, image }) {
  // Show a placeholder when there is no image, or when it fails to load
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <div className={`card status-${status}`}>
      <div className="card-avatar">
        {image && !imageFailed ? (
          <img src={image} alt={name} onError={() => setImageFailed(true)} />
        ) : (
          <span className="avatar-placeholder">?</span>
        )}
      </div>

      <h3>{name}</h3>
      <p>{role}</p>
      <span>{status}</span>
      {currentTask && <small>Working on: {currentTask}</small>}
    </div>
  )
}

export default Card