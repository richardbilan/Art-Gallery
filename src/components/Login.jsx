import { useState } from 'react'
import './Login.css'

function Login({ onLogin }) {
  const [displayName, setDisplayName] = useState('')
  const [avatarType, setAvatarType] = useState('male')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (displayName.trim()) {
      onLogin({
        id: Math.random().toString(36).substr(2, 9),
        displayName: displayName.trim(),
        avatarType
      })
    }
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>Virtual Art Gallery</h1>
        <p>Enter the gallery and explore with others</p>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="displayName">Display Name</label>
            <input
              type="text"
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter your name"
              maxLength={20}
              required
            />
          </div>

          <div className="form-group">
            <label>Choose Your Avatar</label>
            <div className="avatar-selection">
              <button
                type="button"
                className={`avatar-option ${avatarType === 'male' ? 'selected' : ''}`}
                onClick={() => setAvatarType('male')}
              >
                <div className="avatar-preview male">
                  <div className="avatar-head"></div>
                  <div className="avatar-body"></div>
                </div>
                <span>Male</span>
              </button>
              <button
                type="button"
                className={`avatar-option ${avatarType === 'female' ? 'selected' : ''}`}
                onClick={() => setAvatarType('female')}
              >
                <div className="avatar-preview female">
                  <div className="avatar-head"></div>
                  <div className="avatar-body"></div>
                </div>
                <span>Female</span>
              </button>
            </div>
          </div>

          <button type="submit" className="enter-button">
            Enter Gallery
          </button>
        </form>

        <section className="control-guide" aria-labelledby="control-guide-title">
          <h2 id="control-guide-title">How to explore</h2>
          <div className="control-guide-grid">
            <div className="control-guide-card">
              <h3>Laptop / Desktop</h3>
              <ul>
                <li><kbd>W A S D</kbd> or arrow keys <span>Move</span></li>
                <li><kbd>Space</kbd> <span>Jump</span></li>
                <li><span>Click or double-click the gallery, then move the mouse</span> <span>Look around</span></li>
                <li><kbd>Esc</kbd> <span>Unlock the cursor</span></li>
              </ul>
            </div>

            <div className="control-guide-card">
              <h3>Phone / Tablet</h3>
              <ul>
                <li><span>Virtual joystick</span> <span>Move</span></li>
                <li><span>Jump button</span> <span>Jump</span></li>
                <li><span>Drag the open viewing area</span> <span>Look around</span></li>
                <li><span>Tap an artwork</span> <span>View details</span></li>
              </ul>
            </div>
          </div>

          <div className="control-guide-tips">
            <span><kbd>R</kbd> View a nearby artwork</span>
            <span><kbd>Enter</kbd> Send chat</span>
            <span><strong>3rd Person</strong> Toggle the avatar view</span>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Login
