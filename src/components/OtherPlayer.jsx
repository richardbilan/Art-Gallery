import { useRef } from 'react'
import { Text } from '@react-three/drei'
import * as THREE from 'three'

function OtherPlayer({ player, chatMessage }) {
  const groupRef = useRef()

  return (
    <group ref={groupRef} position={player.position || [0, 0, 0]}>
      {/* Avatar Body */}
      <group position={[0, 0, 0]}>
        {/* Head */}
        <mesh position={[0, 1.5, 0]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshStandardMaterial color="#ffd5b4" />
        </mesh>
        
        {/* Body */}
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[0.3, 0.6, 0.2]} />
          <meshStandardMaterial color={player.avatarType === 'male' ? '#4a9eff' : '#ff6b9d'} />
        </mesh>
        
        {/* Legs */}
        <mesh position={[-0.08, 0.6, 0]}>
          <boxGeometry args={[0.1, 0.5, 0.1]} />
          <meshStandardMaterial color="#333" />
        </mesh>
        <mesh position={[0.08, 0.6, 0]}>
          <boxGeometry args={[0.1, 0.5, 0.1]} />
          <meshStandardMaterial color="#333" />
        </mesh>
      </group>

      {/* Display Name */}
      <Text
        position={[0, 2.2, 0]}
        fontSize={0.15}
        color="white"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#000"
      >
        {player.displayName}
      </Text>

      {/* Chat Bubble */}
      {chatMessage && (
        <group position={[0, 2.8, 0]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshStandardMaterial color="white" />
          </mesh>
          <Text
            position={[0, 0, 0.16]}
            fontSize={0.12}
            color="black"
            anchorX="center"
            anchorY="middle"
            maxWidth={1}
          >
            {chatMessage.message}
          </Text>
        </group>
      )}
    </group>
  )
}

export default OtherPlayer
