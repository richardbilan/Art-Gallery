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
      </div>
    </div>
  )
}

export default Login
