const express = require('express')
const http = require('http')
const { Server } = require('socket.io')

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
})

const players = {}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id)

  socket.on('join', (user) => {
    players[socket.id] = {
      id: socket.id,
      displayName: user.displayName,
      avatarType: user.avatarType,
      position: [0, 1.8, 5],
      rotationY: 0,
      isMoving: false,
      isJumping: false
    }
    
    socket.emit('players', players)
    socket.broadcast.emit('playerJoined', players[socket.id])
    console.log(`${user.displayName} joined the gallery`)
  })

  socket.on('move', (payload) => {
    if (!players[socket.id]) return

    // Accept the old position-array payload as well as the richer animated
    // character state used by the current client.
    const movement = Array.isArray(payload) ? { position: payload } : payload
    if (!movement || !Array.isArray(movement.position) || movement.position.length < 3) return

    const player = players[socket.id]
    player.position = movement.position.slice(0, 3).map(Number)
    if (Number.isFinite(movement.rotationY)) player.rotationY = movement.rotationY
    player.isMoving = Boolean(movement.isMoving)
    player.isJumping = Boolean(movement.isJumping)

    socket.broadcast.emit('playerMoved', {
      id: socket.id,
      position: player.position,
      rotationY: player.rotationY,
      isMoving: player.isMoving,
      isJumping: player.isJumping,
    })
  })

  socket.on('chatMessage', (message) => {
    if (players[socket.id]) {
      const player = players[socket.id]
      // Basic spam prevention - max 100 chars
      const sanitizedMessage = message.trim().slice(0, 100)
      if (sanitizedMessage) {
        io.emit('chatMessage', {
          playerId: socket.id,
          message: sanitizedMessage,
          playerName: player.displayName
        })
      }
    }
  })

  socket.on('leave', () => {
    if (players[socket.id]) {
      const playerName = players[socket.id].displayName
      delete players[socket.id]
      socket.broadcast.emit('playerLeft', socket.id)
      console.log(`${playerName} left the gallery`)
    }
  })

  socket.on('disconnect', () => {
    if (players[socket.id]) {
      const playerName = players[socket.id].displayName
      delete players[socket.id]
      socket.broadcast.emit('playerLeft', socket.id)
      console.log(`${playerName} disconnected`)
    }
  })
})

const PORT = process.env.PORT || 3001
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
