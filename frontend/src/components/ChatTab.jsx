import { useState, useEffect, useRef } from 'react'
import { useOffice } from '../context/OfficeContext'
import { sendMessage } from '../api.js'

function ChatTab() {
  const { messages } = useOffice()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [chatError, setChatError] = useState(null)
  const listRef = useRef(null)

  // Scroll only the chat box (never the page) when a message arrives or the tab opens
  useEffect(() => {
    const list = listRef.current
    if (list) {
      list.scrollTop = list.scrollHeight
    }
  }, [messages.length])

  async function handleSend(event) {
    // Stop the browser from reloading the page
    event.preventDefault()

    // 1. Trim the text, and stop if it's empty
    const cleanText = text.trim()
    if (cleanText === '') {
      setChatError('Message is required')
      return
    }

    // 2. Mark as sending and clear any old error
    setSending(true)
    setChatError(null)

    try {
      // 3. Send the message, then empty the input
      await sendMessage(cleanText)
      setText('')
    } catch (err) {
      // 4. Show what went wrong
      setChatError(err.message)
    } finally {
      // 5. Always re-enable the button
      setSending(false)
    }
  }

  return (
    <div className="tab-content">
      <div className="chat-list" ref={listRef}>
        {messages.map((m) => (
          <div key={m.id} className={`message sender-${m.sender}`}>
            {m.content}
          </div>
        ))}
      </div>

      <form className="pill-form" onSubmit={handleSend}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message the manager"
          maxLength={2000}
        />
        <button type="submit" className="btn" disabled={sending}>
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>

      {chatError && <p>{chatError}</p>}
    </div>
  )
}

export default ChatTab