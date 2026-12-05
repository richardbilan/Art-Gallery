# Virtual Art Gallery

A 3D multiplayer virtual art gallery built with React, Three.js, and Socket.IO.

## Features

- **Guest Access**: No registration required - just enter your name and choose an avatar
- **Default Avatars**: Choose between male or female avatar
- **3D Virtual Gallery**: First-person navigation with WASD controls and mouse camera
- **Multiplayer**: See other players in real-time with synchronized movement
- **Real-time Chat**: Public chat with speech bubbles above avatars

## Tech Stack

- **Frontend**: React.js, Three.js, React Three Fiber, Drei
- **Backend**: Node.js, Express, Socket.IO
- **3D Assets**: Procedurally generated (can be replaced with Blender models)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development servers:
```bash
npm run dev
```

This will start both the client (on port 3000) and server (on port 3001) simultaneously.

## Usage

1. Open your browser to `http://localhost:3000`
2. Enter your display name
3. Choose your avatar (male or female)
4. Click "Enter Gallery"
5. Use WASD keys to move, mouse to look around
6. Press Enter to focus chat, type messages, and press Enter to send
7. Click anywhere to lock/unlock mouse pointer

## Controls

- **W**: Move forward
- **S**: Move backward
- **A**: Move left
- **D**: Move right
- **Mouse**: Look around
- **Click**: Lock/unlock pointer
- **Enter**: Focus chat input
- **ESC**: Unlock pointer

## Project Structure

```
├── src/
│   ├── components/
│   │   ├── Login.jsx          # Guest login screen
│   │   ├── Gallery.jsx        # Main gallery component
│   │   ├── GalleryRoom.jsx    # 3D room with artworks
│   │   ├── OtherPlayer.jsx    # Other player avatars
│   │   └── ChatUI.jsx         # Chat interface
│   ├── App.jsx                # Main app component
│   ├── main.jsx               # Entry point
│   └── index.css              # Global styles
├── server/
│   └── index.js               # Socket.IO server
├── package.json
├── vite.config.js
└── index.html
```

## Development Phases

1. ✅ Environment - 3D gallery, walls, floors, artwork
2. ✅ Navigation - First-person controls and collision detection
3. ✅ Avatars - Male/female selection and display names
4. ✅ Multiplayer - Shared environment and synchronized movement
5. ✅ Chat - Public chat and speech bubbles above avatars
6. ⏳ Optimization - Performance, testing, and deployment

## Future Enhancements

- Custom avatar models from Blender
- Multiple exhibition rooms
- Voice chat
- Admin dashboard for artwork management
- User accounts and profiles
- Chat history persistence
