import { useState, useRef, useEffect } from 'react'
import './ChatUI.css'

function ChatUI({ messages, onSendMessage }) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (input.trim()) {
      onSendMessage(input)
      setInput('')
    }
  }

  return (
    <div className="chat-ui">
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-placeholder">
            Press Enter to send a message
          </div>
        )}
        {messages.map((msg, index) => (
          <div key={index} className="chat-message">
            <span className="message-sender">{msg.playerName}:</span>
            <span className="message-text">{msg.message}</span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSubmit} className="chat-input">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          maxLength={100}
        />
        <button type="submit">Send</button>
      </form>
    </div>
  )
}

export default ChatUI
