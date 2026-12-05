import { Canvas } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import GalleryRoom from './GalleryRoom'
import OtherPlayer from './OtherPlayer'
import ChatUI from './ChatUI'
import './Gallery.css'

const socket = io('http://localhost:3001')

function Gallery({ user, onLogout }) {
  const [players, setPlayers] = useState({})
  const [chatMessages, setChatMessages] = useState([])
  const [myPosition, setMyPosition] = useState([0, 1.6, 5])
  const cameraRef = useRef()

  useEffect(() => {
    socket.emit('join', user)

    socket.on('players', (playersData) => {
      setPlayers(playersData)
    })

    socket.on('playerJoined', (player) => {
      setPlayers(prev => ({ ...prev, [player.id]: player }))
    })

    socket.on('playerMoved', ({ id, position }) => {
      setPlayers(prev => ({
        ...prev,
        [id]: prev[id] ? { ...prev[id], position } : prev[id]
      }))
    })

    socket.on('playerLeft', (playerId) => {
      setPlayers(prev => {
        const newPlayers = { ...prev }
        delete newPlayers[playerId]
        return newPlayers
      })
    })

    socket.on('chatMessage', ({ playerId, message, playerName }) => {
      setChatMessages(prev => [...prev, { playerId, message, playerName, timestamp: Date.now() }])
      setTimeout(() => {
        setChatMessages(prev => prev.filter(msg => Date.now() - msg.timestamp < 5000))
      }, 5000)
    })

    return () => {
      socket.emit('leave')
      socket.disconnect()
    }
  }, [user])

  const handleSendMessage = (message) => {
    if (message.trim()) {
      socket.emit('chatMessage', message)
      setChatMessages(prev => [...prev, { playerId: user.id, message, playerName: user.displayName, timestamp: Date.now() }])
      setTimeout(() => {
        setChatMessages(prev => prev.filter(msg => Date.now() - msg.timestamp < 5000))
      }, 5000)
    }
  }

  const handleMove = (position) => {
    setMyPosition(position)
    socket.emit('move', position)
  }

  return (
    <div className="gallery-container">
      <button className="logout-button" onClick={onLogout}>Exit Gallery</button>
      
      <Canvas shadows camera={{ position: [0, 1.8, 5], fov: 75 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[0, 4, 0]} intensity={0.8} color="#ffffff" />
        <pointLight position={[15, 3, 0]} intensity={0.5} color="#fff5e6" />
        <pointLight position={[-15, 3, 0]} intensity={0.5} color="#fff5e6" />
        <pointLight position={[0, 3, 15]} intensity={0.5} color="#fff5e6" />
        <pointLight position={[0, 3, -15]} intensity={0.5} color="#fff5e6" />
        
        <GalleryRoom onPositionChange={handleMove} />
        
        {Object.entries(players).map(([id, player]) => (
          id !== user.id && (
            <OtherPlayer
              key={id}
              player={player}
              chatMessage={chatMessages.find(m => m.playerId === id)}
            />
          )
        ))}
        
        <PointerLockControls />
      </Canvas>

      <ChatUI messages={chatMessages} onSendMessage={handleSendMessage} />
    </div>
  )
}

export default Gallery
