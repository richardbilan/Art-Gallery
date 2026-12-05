import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'

const CHARACTER_EYE_HEIGHT = 1.8

const AVATAR_STYLES = {
  male: {
    shirt: '#3d8de8',
    shirtAccent: '#8bc8ff',
    pants: '#26354d',
    shoes: '#171d2a',
    hair: '#2b1b16',
  },
  female: {
    shirt: '#c65382',
    shirtAccent: '#f4a8c8',
    pants: '#5b304b',
    shoes: '#251622',
    hair: '#3a211b',
  },
}

function wrapChatMessage(message, maxChars = 24, maxLines = 5) {
  const words = String(message ?? '').trim().split(/\s+/).filter(Boolean)
  const lines = []
  let currentLine = ''

  const pushLine = (line) => {
    if (line) lines.push(line)
  }

  words.forEach((word) => {
    let remaining = word
    while (remaining.length > maxChars) {
      if (currentLine) {
        pushLine(currentLine)
        currentLine = ''
      }
      pushLine(remaining.slice(0, maxChars))
      remaining = remaining.slice(maxChars)
    }

    const candidate = currentLine ? `${currentLine} ${remaining}` : remaining
    if (candidate.length > maxChars) {
      pushLine(currentLine)
      currentLine = remaining
    } else {
      currentLine = candidate
    }
  })

  pushLine(currentLine)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxChars - 1)}…`
  }
  return lines.join('\n')
}

function dampAngle(current, target, smoothing, delta) {
  const difference = THREE.MathUtils.euclideanModulo(target - current + Math.PI, Math.PI * 2) - Math.PI
  return current + difference * (1 - Math.exp(-smoothing * delta))
}

function VisitorCharacter({ player, chatMessage, isLocal = false }) {
  const groupRef = useRef()
  const torsoRef = useRef()
  const headRef = useRef()
  const leftArmRef = useRef()
  const rightArmRef = useRef()
  const leftLegRef = useRef()
  const rightLegRef = useRef()
  const animationTime = useRef(Math.random() * Math.PI * 2)

  const style = AVATAR_STYLES[player?.avatarType] ?? AVATAR_STYLES.male
  const wrappedChatMessage = chatMessage ? wrapChatMessage(chatMessage.message) : ''
  const chatLineCount = wrappedChatMessage ? wrappedChatMessage.split('\n').length : 1
  const chatBubbleHeight = Math.max(0.3, chatLineCount * 0.16 + 0.16)
  const chatBubbleBottom = 2.34

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const [x = 0, eyeY = CHARACTER_EYE_HEIGHT, z = 0] = player?.position ?? []
    const targetY = eyeY - CHARACTER_EYE_HEIGHT
    if (isLocal) {
      groupRef.current.position.set(x, targetY, z)
    } else {
      groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, x, 12, delta)
      groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 12, delta)
      groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, z, 12, delta)
    }

    const targetRotation = Number.isFinite(player?.rotationY) ? player.rotationY : groupRef.current.rotation.y
    groupRef.current.rotation.y = dampAngle(groupRef.current.rotation.y, targetRotation, 14, delta)

    const isMoving = Boolean(player?.isMoving)
    const isJumping = Boolean(player?.isJumping)
    animationTime.current += delta * (isMoving ? 10 : 2.2)

    const idleSway = Math.sin(animationTime.current) * (isMoving ? 0.008 : 0.018)
    const walkCycle = Math.sin(animationTime.current) * (isMoving ? 0.62 : 0.025)
    const jumpPose = isJumping ? -0.35 : 0
    const bodyBob = isJumping ? 0.035 : Math.abs(Math.sin(animationTime.current * 2)) * (isMoving ? 0.035 : 0.012)

    torsoRef.current.position.y = 0.98 + bodyBob
    torsoRef.current.rotation.z = idleSway
    headRef.current.position.y = 1.62 + bodyBob
    headRef.current.rotation.z = idleSway * 0.7

    leftArmRef.current.rotation.x = -walkCycle + jumpPose
    rightArmRef.current.rotation.x = walkCycle + jumpPose
    leftLegRef.current.rotation.x = walkCycle
    rightLegRef.current.rotation.x = -walkCycle
  })

  return (
    <group ref={groupRef} name={isLocal ? 'local-visitor-character' : `visitor-${player?.id ?? 'unknown'}`}>
      <group ref={torsoRef} position={[0, 0.98, 0]}>
        <mesh castShadow position={[0, 0, 0]}>
          <boxGeometry args={[0.52, 0.72, 0.34]} />
          <meshStandardMaterial color={style.shirt} roughness={0.72} />
        </mesh>
        <mesh castShadow position={[0, -0.43, 0]}>
          <boxGeometry args={[0.38, 0.16, 0.3]} />
          <meshStandardMaterial color={style.shirtAccent} roughness={0.72} />
        </mesh>
      </group>

      <group ref={headRef} position={[0, 1.62, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.25, 12, 8]} />
          <meshStandardMaterial color="#f1bd98" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0, 0.12, -0.035]}>
          <sphereGeometry args={[0.255, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <meshStandardMaterial color={style.hair} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, -0.02, 0.235]}>
          <boxGeometry args={[0.045, 0.055, 0.04]} />
          <meshStandardMaterial color="#c98e70" roughness={0.8} />
        </mesh>
      </group>

      <group ref={leftArmRef} position={[-0.34, 1.2, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <boxGeometry args={[0.16, 0.55, 0.17]} />
          <meshStandardMaterial color={style.shirt} roughness={0.75} />
        </mesh>
        <mesh castShadow position={[0, -0.59, 0]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshStandardMaterial color="#f1bd98" roughness={0.8} />
        </mesh>
      </group>

      <group ref={rightArmRef} position={[0.34, 1.2, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <boxGeometry args={[0.16, 0.55, 0.17]} />
          <meshStandardMaterial color={style.shirt} roughness={0.75} />
        </mesh>
        <mesh castShadow position={[0, -0.59, 0]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshStandardMaterial color="#f1bd98" roughness={0.8} />
        </mesh>
      </group>

      <group ref={leftLegRef} position={[-0.13, 0.62, 0]}>
        <mesh castShadow position={[0, -0.29, 0]}>
          <boxGeometry args={[0.19, 0.58, 0.2]} />
          <meshStandardMaterial color={style.pants} roughness={0.82} />
        </mesh>
        <mesh castShadow position={[0, -0.55, 0.08]}>
          <boxGeometry args={[0.22, 0.14, 0.36]} />
          <meshStandardMaterial color={style.shoes} roughness={0.9} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.13, 0.62, 0]}>
        <mesh castShadow position={[0, -0.29, 0]}>
          <boxGeometry args={[0.19, 0.58, 0.2]} />
          <meshStandardMaterial color={style.pants} roughness={0.82} />
        </mesh>
        <mesh castShadow position={[0, -0.55, 0.08]}>
          <boxGeometry args={[0.22, 0.14, 0.36]} />
          <meshStandardMaterial color={style.shoes} roughness={0.9} />
        </mesh>
      </group>

      <Billboard position={[0, 2.16, 0]} follow>
        <Text
          fontSize={0.15}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#000"
        >
          {player?.displayName ?? ''}
        </Text>
      </Billboard>

      {chatMessage && (
        <Billboard position={[0, chatBubbleBottom + chatBubbleHeight / 2, 0]} follow>
          <RoundedBox args={[1.8, chatBubbleHeight, 0.04]} radius={0.055} smoothness={4} position={[0, 0, -0.02]}>
            <meshBasicMaterial color="white" transparent opacity={0.94} side={THREE.DoubleSide} />
          </RoundedBox>
          <Text
            position={[0, 0, 0.02]}
            fontSize={0.12}
            color="black"
            anchorX="center"
            anchorY="middle"
            maxWidth={1.58}
            lineHeight={0.16}
            textAlign="center"
          >
            {wrappedChatMessage}
          </Text>
        </Billboard>
      )}
    </group>
  )
}

export default VisitorCharacter
