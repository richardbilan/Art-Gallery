import { useState } from 'react'
import Login from './components/Login'
import Gallery from './components/Gallery'

function App() {
  const [user, setUser] = useState(null)

  const handleLogin = (userData) => {
    setUser(userData)
  }

  return (
    <div>
      {user ? <Gallery user={user} onLogout={() => setUser(null)} /> : <Login onLogin={handleLogin} />}
    </div>
  )
}

export default App
