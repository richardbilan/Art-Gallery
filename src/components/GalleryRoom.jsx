import { useRef, useEffect } from 'react'
import { useFrame, useThree, useLoader } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { artworks } from '../data/artworks'

// Collision footprints for the visible wall boxes. Keeping these in the same
// coordinate system as the meshes prevents the camera from entering walls or
// exposing the unfinished rooms behind them.
const PLAYER_RADIUS = 0.45
const WALLS = [
  { minX: -20.5, maxX: -19.5, minZ: -20.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  { minX: -10.5, maxX: -9.5, minZ: -20.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  { minX: 9.5, maxX: 10.5, minZ: -20.5, maxZ: -2.5, minY: 0, maxY: 4.5 },
  { minX: 9.5, maxX: 10.5, minZ: 2.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  { minX: 19.5, maxX: 20.5, minZ: -20.5, maxZ: -2.5, minY: 0, maxY: 4.5 },
  { minX: 19.5, maxX: 20.5, minZ: 2.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  // Solid end closures at the two corners of the passage (the side spaces stay open).
  { minX: 9.5, maxX: 20.5, minZ: -20.5, maxZ: -19.5, minY: 0, maxY: 8.5 },
  { minX: 9.5, maxX: 20.5, minZ: 19.5, maxZ: 20.5, minY: 0, maxY: 8.5 },
  { minX: 29.5, maxX: 30.5, minZ: -20.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  { minX: -10.5, maxX: 10.5, minZ: -20.5, maxZ: -19.5, minY: 0, maxY: 4.5 },
  { minX: -10.5, maxX: 10.5, minZ: 19.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  { minX: 19.5, maxX: 30.5, minZ: -20.5, maxZ: -19.5, minY: 0, maxY: 4.5 },
  { minX: 19.5, maxX: 30.5, minZ: 19.5, maxZ: 20.5, minY: 0, maxY: 4.5 },
  // The staircase has no visible side railing, so do not add an invisible
  // collision strip here. Keeping that hidden footprint trapped players on
  // the edge of a step; stair height handling below still keeps movement on
  // the actual treads and landings.
  // Second-floor partitions, including the closed wall above the stair side.
  { minX: -10.5, maxX: -9.5, minZ: -20.5, maxZ: 20.5, minY: 4, maxY: 8.5 },
  { minX: 9.5, maxX: 10.5, minZ: -20.5, maxZ: 20.5, minY: 4, maxY: 8.5 },
  { minX: -10.5, maxX: 10.5, minZ: -20.5, maxZ: -19.5, minY: 4, maxY: 8.5 },
  { minX: -10.5, maxX: 10.5, minZ: 19.5, maxZ: 20.5, minY: 4, maxY: 8.5 },
]

function collidesWithWall(x, z, eyeHeight) {
  const feetY = eyeHeight - 1.65
  const headY = eyeHeight + 0.15

  return WALLS.some((wall) => {
    if (feetY >= wall.maxY || headY <= wall.minY) return false
    const closestX = THREE.MathUtils.clamp(x, wall.minX, wall.maxX)
    const closestZ = THREE.MathUtils.clamp(z, wall.minZ, wall.maxZ)
    const dx = x - closestX
    const dz = z - closestZ
    return dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS
  })
}

const WALL_TRIM_COLOR = '#5a3825'
const WALL_TRIM_HEIGHT = 0.26
const WALL_TRIM_DEPTH = 0.14
const WALL_THICKNESS = 1

// Every visible wall segment uses the same pair of trims. A wall can expose
// one or both faces, which keeps decorations on the room side without ever
// bridging a doorway or passage opening.
function WallDecoration({ id, axis = 'z', length, center, bottomY, topY, sides = [1] }) {
  const [centerX, , centerZ] = center
  const size = axis === 'x'
    ? [length, WALL_TRIM_HEIGHT, WALL_TRIM_DEPTH]
    : [WALL_TRIM_DEPTH, WALL_TRIM_HEIGHT, length]

  return (
    <group name={`wall-decoration-${id}`}>
      {sides.map((side) => {
        const facePosition = axis === 'x'
          ? [centerX, 0, centerZ + side * (WALL_THICKNESS / 2 + WALL_TRIM_DEPTH / 2)]
          : [centerX + side * (WALL_THICKNESS / 2 + WALL_TRIM_DEPTH / 2), 0, centerZ]

        return (
          <group key={`${id}-${side}`}>
            <mesh position={[facePosition[0], bottomY + WALL_TRIM_HEIGHT / 2, facePosition[2]]}>
              <boxGeometry args={size} />
              <meshStandardMaterial color={WALL_TRIM_COLOR} roughness={0.5} />
            </mesh>
            <mesh position={[facePosition[0], topY - WALL_TRIM_HEIGHT / 2, facePosition[2]]}>
              <boxGeometry args={size} />
              <meshStandardMaterial color={WALL_TRIM_COLOR} roughness={0.5} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

const WALL_DECORATIONS = [
  // Ground floor main hall and room partitions.
  { id: 'ground-main-left', axis: 'z', length: 20, center: [-10, 0, 0], bottomY: 0, topY: 4.5, sides: [1] },
  { id: 'ground-main-right-north', axis: 'z', length: 7.5, center: [10, 0, 6.25], bottomY: 0, topY: 4.5, sides: [-1] },
  { id: 'ground-main-right-south', axis: 'z', length: 7.5, center: [10, 0, -6.25], bottomY: 0, topY: 4.5, sides: [-1] },
  { id: 'ground-north-left', axis: 'z', length: 10, center: [-10, 0, -15], bottomY: 0, topY: 4.5, sides: [1] },
  { id: 'ground-north-right', axis: 'z', length: 10, center: [10, 0, -15], bottomY: 0, topY: 4.5, sides: [-1] },
  { id: 'ground-north-back', axis: 'x', length: 20, center: [0, 0, -20], bottomY: 0, topY: 4.5, sides: [1] },
  { id: 'ground-south-left', axis: 'z', length: 10, center: [-10, 0, 15], bottomY: 0, topY: 4.5, sides: [1] },
  { id: 'ground-south-right', axis: 'z', length: 10, center: [10, 0, 15], bottomY: 0, topY: 4.5, sides: [-1] },
  { id: 'ground-south-front', axis: 'x', length: 20, center: [0, 0, 20], bottomY: 0, topY: 4.5, sides: [-1] },

  // Outer boundary and passage walls. The divider at x=20 is decorated on
  // both faces, while its split segments leave the central opening clear.
  { id: 'outer-left', axis: 'z', length: 40, center: [-20, 0, 0], bottomY: 0, topY: 4.5, sides: [1] },
  { id: 'outer-right-north', axis: 'z', length: 17.5, center: [20, 0, 11.25], bottomY: 0, topY: 4.5, sides: [-1, 1] },
  { id: 'outer-right-south', axis: 'z', length: 17.5, center: [20, 0, -11.25], bottomY: 0, topY: 4.5, sides: [-1, 1] },
  { id: 'passage-end-north', axis: 'x', length: 10, center: [15, 0, -20], bottomY: 0, topY: 8.5, sides: [1] },
  { id: 'passage-end-south', axis: 'x', length: 10, center: [15, 0, 20], bottomY: 0, topY: 8.5, sides: [-1] },
  { id: 'new-gallery-right', axis: 'z', length: 40, center: [30, 0, 0], bottomY: 0, topY: 4.5, sides: [-1] },
  { id: 'new-gallery-back', axis: 'x', length: 10, center: [25, 0, -20], bottomY: 0, topY: 4.5, sides: [1] },
  { id: 'new-gallery-front', axis: 'x', length: 10, center: [25, 0, 20], bottomY: 0, topY: 4.5, sides: [-1] },

  // Upper floor walls (the bottom trim sits on the upper floor at y=4).
  { id: 'upper-main-left', axis: 'z', length: 20, center: [-10, 0, 0], bottomY: 4, topY: 8.5, sides: [1] },
  { id: 'upper-main-right', axis: 'z', length: 20, center: [10, 0, 0], bottomY: 4, topY: 8.5, sides: [-1] },
  { id: 'upper-north-left', axis: 'z', length: 10, center: [-10, 0, -15], bottomY: 4, topY: 8.5, sides: [1] },
  { id: 'upper-north-right', axis: 'z', length: 10, center: [10, 0, -15], bottomY: 4, topY: 8.5, sides: [-1] },
  { id: 'upper-north-back', axis: 'x', length: 20, center: [0, 0, -20], bottomY: 4, topY: 8.5, sides: [1] },
  { id: 'upper-south-left', axis: 'z', length: 10, center: [-10, 0, 15], bottomY: 4, topY: 8.5, sides: [1] },
  { id: 'upper-south-right', axis: 'z', length: 10, center: [10, 0, 15], bottomY: 4, topY: 8.5, sides: [-1] },
  { id: 'upper-south-front', axis: 'x', length: 20, center: [0, 0, 20], bottomY: 4, topY: 8.5, sides: [-1] },
]

const ARTWORK_INTERACTION_DISTANCE = 4.5
const ARTWORK_FACING_DOT = 0.62
const WALKABLE_HEIGHT_SMOOTHING = 32

// Eye height for the actual stair meshes. The player position stores eye
// height, while the visible avatar is placed 1.8 units below it.
function getStairEyeHeight(worldZ) {
  if (worldZ < 10.3) return 2.025 // lower landing top: y = 0.225
  // The upper landing spans world z=16.95..19.45. Switch to its surface
  // as soon as the player enters it so the avatar is never embedded in the
  // landing while the final steps pass underneath that platform.
  if (worldZ < 16.95) {
    const stepIndex = THREE.MathUtils.clamp(Math.floor((worldZ - 10.3) / 0.7), 0, 10)
    return 2.11 + stepIndex * 0.4 // tread top plus eye height
  }
  return 6.575 // upper landing top: y = 4.775
}

function isEditableTarget(target) {
  return typeof HTMLElement !== 'undefined' && target instanceof HTMLElement && (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

function GalleryRoom({
  onPositionChange,
  inputRef,
  touchEnabled = false,
  thirdPerson = false,
  controlsPaused = false,
  onArtworkCandidate,
  onArtworkSelect,
  onReady,
}) {
  const { camera, scene, gl } = useThree()
  const artworkTextures = useLoader(THREE.TextureLoader, artworks.map((artwork) => artwork.image))
  artworkTextures.forEach((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace
  })

  useEffect(() => {
    onReady?.()
  }, [onReady])
  const moveForward = useRef(false)
  const moveBackward = useRef(false)
  const moveLeft = useRef(false)
  const moveRight = useRef(false)
  const lastPosition = useRef([0, 0, 0])
  const playerPositionRef = useRef(null)
  const thirdPersonRef = useRef(thirdPerson)
  const lastCharacterState = useRef({ isMoving: false, isJumping: false, rotationY: 0 })
  const characterRotation = useRef(0)
  const isJumping = useRef(false)
  const jumpVelocity = useRef(0)
  const artworkRefs = useRef(new Map())
  const nearbyArtworkRef = useRef(null)
  const controlsPausedRef = useRef(controlsPaused)
  const interactionRaycaster = useRef(new THREE.Raycaster())
  const interactionVectors = useRef({
    interactionOrigin: new THREE.Vector3(),
    artworkPosition: new THREE.Vector3(),
    toArtwork: new THREE.Vector3(),
    artworkNormal: new THREE.Vector3(),
    toCamera: new THREE.Vector3(),
    cameraForward: new THREE.Vector3(),
    artworkQuaternion: new THREE.Quaternion(),
  })

  useEffect(() => {
    controlsPausedRef.current = controlsPaused
  }, [controlsPaused])

  useEffect(() => {
    thirdPersonRef.current = thirdPerson
    if (!thirdPerson && playerPositionRef.current) {
      camera.position.copy(playerPositionRef.current)
    }
  }, [camera, thirdPerson])

  const isArtworkInteractable = (artwork) => {
    const artworkGroup = artworkRefs.current.get(artwork.id)
    if (!artworkGroup) return false

    const {
      interactionOrigin,
      artworkPosition,
      toArtwork,
      artworkNormal,
      toCamera,
      cameraForward,
      artworkQuaternion,
    } = interactionVectors.current

    if (thirdPersonRef.current && playerPositionRef.current) {
      interactionOrigin.copy(playerPositionRef.current)
    } else {
      interactionOrigin.copy(camera.position)
    }

    artworkGroup.getWorldPosition(artworkPosition)
    toArtwork.subVectors(artworkPosition, interactionOrigin)
    const distance = toArtwork.length()
    if (distance > ARTWORK_INTERACTION_DISTANCE || distance < 0.01) return false

    toArtwork.normalize()
    camera.getWorldDirection(cameraForward)
    if (cameraForward.dot(toArtwork) < ARTWORK_FACING_DOT) return false

    artworkNormal.set(0, 0, 1).applyQuaternion(artworkGroup.getWorldQuaternion(artworkQuaternion)).normalize()
    toCamera.subVectors(interactionOrigin, artworkPosition).normalize()
    if (artworkNormal.dot(toCamera) < ARTWORK_FACING_DOT) return false

    const raycaster = interactionRaycaster.current
    raycaster.set(interactionOrigin, toArtwork)
    raycaster.far = distance + 0.15
    const firstHit = raycaster
      .intersectObjects(scene.children, true)
      .find((hit) => {
        let node = hit.object
        while (node) {
          if (node.name === 'local-visitor-character' || node.name.startsWith('visitor-')) return false
          node = node.parent
        }
        return true
      })
    if (!firstHit) return false

    let hitNode = firstHit.object
    while (hitNode) {
      if (hitNode === artworkGroup) return true
      hitNode = hitNode.parent
    }
    return false
  }

  const findNearestArtwork = () => {
    const interactionOrigin = thirdPersonRef.current && playerPositionRef.current
      ? playerPositionRef.current
      : camera.position
    const candidates = artworks
      .filter((artwork) => isArtworkInteractable(artwork))
      .sort((first, second) => {
        const firstGroup = artworkRefs.current.get(first.id)
        const secondGroup = artworkRefs.current.get(second.id)
        const firstDistance = firstGroup?.position.distanceTo(interactionOrigin) ?? Infinity
        const secondDistance = secondGroup?.position.distanceTo(interactionOrigin) ?? Infinity
        return firstDistance - secondDistance
      })
    return candidates[0] ?? null
  }

  const findArtworkFromTap = (clientX, clientY) => {
    const bounds = gl.domElement.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return null

    const pointer = new THREE.Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1
    )
    const raycaster = interactionRaycaster.current
    raycaster.setFromCamera(pointer, camera)
    raycaster.far = Infinity
    const firstHit = raycaster
      .intersectObjects(scene.children, true)
      .find((hit) => {
        let node = hit.object
        while (node) {
          if (node.name === 'local-visitor-character' || node.name.startsWith('visitor-')) return false
          node = node.parent
        }
        return true
      })
    if (!firstHit) return null

    let hitNode = firstHit.object
    while (hitNode) {
      for (const [artworkId, artworkGroup] of artworkRefs.current.entries()) {
        if (hitNode === artworkGroup) {
          return artworks.find((artwork) => artwork.id === artworkId) ?? null
        }
      }
      hitNode = hitNode.parent
    }
    return null
  }

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (controlsPausedRef.current) return
      if (isEditableTarget(event.target)) return

      if (event.code === 'KeyR') {
        const nearbyArtwork = nearbyArtworkRef.current
        if (nearbyArtwork) {
          event.preventDefault()
          onArtworkSelect?.(nearbyArtwork)
        }
        return
      }

      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp': moveForward.current = true; event.preventDefault(); break
        case 'KeyS':
        case 'ArrowDown': moveBackward.current = true; event.preventDefault(); break
        case 'KeyA':
        case 'ArrowLeft': moveLeft.current = true; event.preventDefault(); break
        case 'KeyD':
        case 'ArrowRight': moveRight.current = true; event.preventDefault(); break
        case 'Space': 
          event.preventDefault()
          if (!isJumping.current) {
            isJumping.current = true
            jumpVelocity.current = 8
          }
          break
      }
    }

    const handleKeyUp = (event) => {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp': moveForward.current = false; break
        case 'KeyS':
        case 'ArrowDown': moveBackward.current = false; break
        case 'KeyA':
        case 'ArrowLeft': moveLeft.current = false; break
        case 'KeyD':
        case 'ArrowRight': moveRight.current = false; break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keyup', handleKeyUp)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('keyup', handleKeyUp)
    }
  }, [onArtworkSelect])

  useFrame((state, delta) => {
    const speed = 5
    if (!playerPositionRef.current) {
      playerPositionRef.current = camera.position.clone()
    }
    const playerPosition = playerPositionRef.current

    if (controlsPausedRef.current) {
      moveForward.current = false
      moveBackward.current = false
      moveLeft.current = false
      moveRight.current = false
      isJumping.current = false
      jumpVelocity.current = 0
      if (inputRef?.current) {
        inputRef.current.moveX = 0
        inputRef.current.moveY = 0
        inputRef.current.lookDeltaX = 0
        inputRef.current.lookDeltaY = 0
        inputRef.current.jumpRequested = false
      }
      return
    }

    if (inputRef?.current?.tapRequested) {
      const { tapX, tapY } = inputRef.current
      inputRef.current.tapRequested = false
      const tappedArtwork = findArtworkFromTap(tapX, tapY)
      if (tappedArtwork && isArtworkInteractable(tappedArtwork)) {
        onArtworkSelect?.(tappedArtwork.id)
      }
    }

    const nearbyArtwork = findNearestArtwork()
    const nearbyArtworkId = nearbyArtwork?.id ?? null
    if (nearbyArtworkRef.current !== nearbyArtworkId) {
      nearbyArtworkRef.current = nearbyArtworkId
      onArtworkCandidate?.(nearbyArtworkId)
    }

    // Touch camera input feeds the same camera used by desktop pointer lock.
    // The overlay only writes deltas into inputRef; applying them here keeps
    // movement, collision, and multiplayer position updates in one loop.
    if (touchEnabled || thirdPersonRef.current) {
      // Keep the camera upright. Only yaw and pitch are user-controlled;
      // preserving any inherited Z rotation makes the whole gallery appear
      // diagonally tilted after switching into touch mode.
      camera.rotation.order = 'YXZ'
      camera.rotation.z = 0
    }

    if (touchEnabled && inputRef?.current) {
      const { lookDeltaX = 0, lookDeltaY = 0 } = inputRef.current
      if (lookDeltaX || lookDeltaY) {
        camera.rotation.y -= lookDeltaX * 0.003
        camera.rotation.x -= lookDeltaY * 0.003
        camera.rotation.x = THREE.MathUtils.clamp(
          camera.rotation.x,
          -Math.PI / 2 + 0.05,
          Math.PI / 2 - 0.05
        )
        inputRef.current.lookDeltaX = 0
        inputRef.current.lookDeltaY = 0
      }

      if (inputRef.current.jumpRequested) {
        if (!isJumping.current) {
          isJumping.current = true
          jumpVelocity.current = 8
        }
        inputRef.current.jumpRequested = false
      }
    }

    // Get camera's forward and right vectors
    const forward = new THREE.Vector3()
    const right = new THREE.Vector3()
    camera.getWorldDirection(forward)
    forward.y = 0
    forward.normalize()
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0))
    
    // Calculate movement direction based on camera orientation
    const moveDir = new THREE.Vector3(0, 0, 0)
    
    if (moveForward.current) moveDir.add(forward)
    if (moveBackward.current) moveDir.sub(forward)
    if (moveLeft.current) moveDir.sub(right)
    if (moveRight.current) moveDir.add(right)

    if (touchEnabled && inputRef?.current) {
      const { moveX = 0, moveY = 0 } = inputRef.current
      moveDir.addScaledVector(right, moveX)
      // A joystick pushed upward has a negative Y value, so invert it for
      // the camera's forward direction.
      moveDir.addScaledVector(forward, -moveY)
    }
    
    const isMoving = moveDir.lengthSq() > 0.0001
    if (isMoving) {
      moveDir.normalize()
      characterRotation.current = Math.atan2(moveDir.x, moveDir.z)
    }
    
    // Apply movement with collision detection
    const moveAmount = moveDir.multiplyScalar(speed * delta)
    const newX = playerPosition.x + moveAmount.x
    const newZ = playerPosition.z + moveAmount.z
    
    // Wall collision is resolved once below from the same AABBs used by the
    // visible scene. Keeping one resolver avoids stale doorway checks creating
    // invisible barriers in the middle of the passage.
    
    // Handle stairs and second floor height
    // Staircase area (solid centered: x: 6 to 10, z: 9.5 to 19.5)
    if (newX > 6 && newX < 10 && newZ > 9.5 && newZ < 19.5) {
      const stairGroundY = getStairEyeHeight(newZ)
      
      // Apply jump physics on stairs
      if (isJumping.current) {
        jumpVelocity.current -= 20 * delta // Gravity
        playerPosition.y += jumpVelocity.current * delta
        
        // Check if landed on stairs
        if (playerPosition.y <= stairGroundY) {
          playerPosition.y = stairGroundY
          isJumping.current = false
          jumpVelocity.current = 0
        }
      } else {
        // Settle quickly onto each tread instead of snapping by a full step;
        // this removes the visible bounce while keeping the avatar supported.
        playerPosition.y = THREE.MathUtils.damp(
          playerPosition.y,
          stairGroundY,
          WALKABLE_HEIGHT_SMOOTHING,
          delta
        )
      }
    }
    
    // The former z=3..13 auxiliary hallway was duplicate geometry and blocked
    // the real route, so it has no collision volume anymore.
    // Second floor (full structure at y=4, check if player is high enough and NOT on staircase)
    // Also prevent walking through floor opening above staircase
    if (playerPosition.y > 4 && !(newX > 6 && newX < 10 && newZ > 9.5 && newZ < 19.5)) {
      // Apply jump physics on second floor
      if (isJumping.current) {
        jumpVelocity.current -= 20 * delta // Gravity
        playerPosition.y += jumpVelocity.current * delta
        
        // Check if landed on second floor
        if (playerPosition.y <= 5.8) {
          playerPosition.y = 5.8
          isJumping.current = false
          jumpVelocity.current = 0
        }
      } else {
        playerPosition.y = THREE.MathUtils.damp(
          playerPosition.y,
          5.8,
          WALKABLE_HEIGHT_SMOOTHING,
          delta
        )
      }
      
      // Prevent walking through floor opening above staircase on second floor
      if (newZ > 9.5 && newZ < 19.5 && newX > 6 && newX < 10) {
        moveAmount.z = 0
        moveAmount.x = 0
      }
      
    }
    // Ground floor (not on staircase and not on second floor)
    if (playerPosition.y <= 4 && !(newX > 6 && newX < 10 && newZ > 9.5 && newZ < 19.5)) {
      // Apply jump physics
      if (isJumping.current) {
        jumpVelocity.current -= 20 * delta // Gravity
        playerPosition.y += jumpVelocity.current * delta
        
        // Check if landed
        if (playerPosition.y <= 1.8) {
          playerPosition.y = 1.8
          isJumping.current = false
          jumpVelocity.current = 0
        }
      } else {
        playerPosition.y = THREE.MathUtils.damp(
          playerPosition.y,
          1.8,
          WALKABLE_HEIGHT_SMOOTHING,
          delta
        )
      }
    }
    
    // Resolve the final movement against the same wall footprints used by the
    // scene. Substeps prevent tunnelling through a wall at high frame times,
    // while testing each axis separately keeps doorway corners navigable.
    const totalX = moveAmount.x
    const totalZ = moveAmount.z
    const substeps = Math.max(1, Math.ceil(Math.max(Math.abs(totalX), Math.abs(totalZ)) / (PLAYER_RADIUS * 0.5)))
    const stepX = totalX / substeps
    const stepZ = totalZ / substeps
    let resolvedX = playerPosition.x
    let resolvedZ = playerPosition.z

    for (let step = 0; step < substeps; step += 1) {
      const candidateX = resolvedX + stepX
      if (!collidesWithWall(candidateX, resolvedZ, playerPosition.y)) resolvedX = candidateX

      const candidateZ = resolvedZ + stepZ
      if (!collidesWithWall(resolvedX, candidateZ, playerPosition.y)) resolvedZ = candidateZ
    }

    playerPosition.x = resolvedX
    playerPosition.z = resolvedZ

    // In third-person mode the camera follows behind the same player position
    // used for collision and multiplayer sync. The camera's yaw still comes
    // from pointer lock or touch dragging, so movement and looking remain
    // connected to the existing controls.
    if (thirdPersonRef.current) {
      const cameraForward = new THREE.Vector3()
      camera.getWorldDirection(cameraForward)
      cameraForward.y = 0
      if (cameraForward.lengthSq() < 0.0001) cameraForward.set(0, 0, -1)
      cameraForward.normalize()
      const followDistance = 4.5
      camera.position.set(
        playerPosition.x - cameraForward.x * followDistance,
        playerPosition.y + 0.7,
        playerPosition.z - cameraForward.z * followDistance
      )
    } else {
      camera.position.copy(playerPosition)
    }

    // Emit position change if moved significantly
    const currentPosition = [playerPosition.x, playerPosition.y, playerPosition.z]
    const distance = Math.sqrt(
      Math.pow(currentPosition[0] - lastPosition.current[0], 2) +
      Math.pow(currentPosition[1] - lastPosition.current[1], 2) +
      Math.pow(currentPosition[2] - lastPosition.current[2], 2)
    )
    
    const characterState = {
      rotationY: characterRotation.current,
      isMoving,
      isJumping: isJumping.current,
    }
    const stateChanged = characterState.isMoving !== lastCharacterState.current.isMoving ||
      characterState.isJumping !== lastCharacterState.current.isJumping ||
      Math.abs(characterState.rotationY - lastCharacterState.current.rotationY) > 0.04

    if ((distance > 0.1 || stateChanged) && onPositionChange) {
      lastPosition.current = currentPosition
      lastCharacterState.current = characterState
      onPositionChange(currentPosition, characterState)
    }
  })

  return (
    <group>
      {/* Floor - Light grey glossy for better visibility */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 40]} />
        <meshStandardMaterial color="#4a4a4a" roughness={0.15} metalness={0.5} />
      </mesh>

      {/* Ceiling - Main white with precise opening above staircase only */}
      {/* Staircase footprint: x=6 to 10, z=9.5 to 19.5 */}
      {/* Left section (x: -20 to 6, z: -20 to 20) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[-7, 4.5, 0]}>
        <planeGeometry args={[26, 40]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.8} />
      </mesh>
      {/* Middle section in front of stairs (x: 6 to 10, z: -20 to 9.5) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[8, 4.5, -5.25]}>
        <planeGeometry args={[4, 29.5]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.8} />
      </mesh>
      {/* Middle section behind stairs (x: 6 to 10, z: 19.5 to 20) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[8, 4.5, 19.75]}>
        <planeGeometry args={[4, 0.5]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.8} />
      </mesh>
      {/* Right section (x: 10 to 20, z: -20 to 20) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[15, 4.5, 0]}>
        <planeGeometry args={[10, 40]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.8} />
      </mesh>
      {/* New gallery room section (x: 20 to 30, z: -20 to 20) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[25, 4.5, 0]}>
        <planeGeometry args={[10, 40]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.8} />
      </mesh>
      
      {/* Ceiling trim - full except above staircase */}
      {/* Left section */}
      <mesh position={[-7, 4.4, 0]}>
        <boxGeometry args={[26, 0.1, 40]} />
        <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* Middle section in front of stairs */}
      <mesh position={[8, 4.4, -5.25]}>
        <boxGeometry args={[4, 0.1, 29.5]} />
        <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* Middle section behind stairs */}
      <mesh position={[8, 4.4, 19.75]}>
        <boxGeometry args={[4, 0.1, 0.5]} />
        <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* New gallery room section */}
      <mesh position={[25, 4.4, 0]}>
        <boxGeometry args={[10, 0.1, 40]} />
        <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
      </mesh>
      
      {/* Recessed ceiling lights throughout museum */}
      {[
        [0, 4.3, 0], [-10, 4.3, 0], [0, 4.3, -10], [0, 4.3, 10],
        [-10, 4.3, -10], [10, 4.3, -10], [-10, 4.3, 10], [10, 4.3, 10],
        [0, 4.3, -19], [0, 4.3, 19], [-19, 4.3, -10], [19, 4.3, 10]
      ].map((pos, idx) => (
        <group key={`ceiling-light-${idx}`}>
          <mesh position={pos}>
            <cylinderGeometry args={[0.3, 0.3, 0.1, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}


      {/* Main Hall Walls */}
      {/* Left Wall */}
      <mesh position={[-10, 2.25, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Right Wall - with opening for hallway (z=-2.5 to 2.5) */}
      {/* Upper section (z: 2.5 to 10) */}
      <mesh position={[10, 2.25, 6.25]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7.5, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Lower section (z: -10 to -2.5) */}
      <mesh position={[10, 2.25, -6.25]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7.5, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      
      {/* North Room Walls */}
      <mesh position={[-10, 2.25, -15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[10, 2.25, -15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.25, -20]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      
      {/* South Room Walls */}
      <mesh position={[-10, 2.25, 15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Solid right wall beside the stairs; the former door opening is closed. */}
      <mesh position={[10, 2.25, 15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.25, 20]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>

      {/* Second Floor - Full Structure */}
      {/* Second Floor Floor with precise opening above staircase only */}
      {/* Staircase footprint: x=6 to 10, z=9.5 to 19.5 */}
      {/* Left section (x: -20 to 6, z: -20 to 20) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7, 4, 0]} receiveShadow>
        <planeGeometry args={[26, 40]} />
        <meshStandardMaterial color="#4a4a4a" roughness={0.15} metalness={0.5} />
      </mesh>
      {/* Middle section in front of stairs (x: 6 to 10, z: -20 to 9.5) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[8, 4, -5.25]} receiveShadow>
        <planeGeometry args={[4, 29.5]} />
        <meshStandardMaterial color="#4a4a4a" roughness={0.15} metalness={0.5} />
      </mesh>
      {/* Middle section behind stairs (x: 6 to 10, z: 19.5 to 20) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[8, 4, 19.75]} receiveShadow>
        <planeGeometry args={[4, 0.5]} />
        <meshStandardMaterial color="#4a4a4a" roughness={0.15} metalness={0.5} />
      </mesh>
      {/* Right section (x: 10 to 20, z: -20 to 20) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[15, 4, 0]} receiveShadow>
        <planeGeometry args={[10, 40]} />
        <meshStandardMaterial color="#4a4a4a" roughness={0.15} metalness={0.5} />
      </mesh>
      
      {/* Second Floor Ceiling - solid */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 8.5, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.8} />
      </mesh>
      
      {/* Second Floor Ceiling trim */}
      <mesh position={[0, 8.4, 0]}>
        <boxGeometry args={[40, 0.1, 40]} />
        <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
      </mesh>
      
      {/* Second Floor Recessed ceiling lights */}
      {[
        [0, 8.3, 0], [-10, 8.3, 0], [10, 8.3, 0], [0, 8.3, -10], [0, 8.3, 10],
        [-10, 8.3, -10], [10, 8.3, -10], [-10, 8.3, 10], [10, 8.3, 10],
        [0, 8.3, -19], [0, 8.3, 19], [-19, 8.3, -10], [19, 8.3, 10]
      ].map((pos, idx) => (
        <group key={`ceiling-light-2f-${idx}`}>
          <mesh position={pos}>
            <cylinderGeometry args={[0.3, 0.3, 0.1, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}
      
      {/* Second Floor Main Hall Walls */}
      {/* Left Wall */}
      <mesh position={[-10, 6.25, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Right Wall - solid */}
      <mesh position={[10, 6.25, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      
      {/* Second Floor North Room Walls */}
      <mesh position={[-10, 6.25, -15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[10, 6.25, -15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 6.25, -20]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      
      {/* Second Floor South Room Walls */}
      <mesh position={[-10, 6.25, 15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Right wall - solid */}
      <mesh position={[10, 6.25, 15]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 6.25, 20]} receiveShadow>
        <boxGeometry args={[20, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      
      {/* Staircase in Main Hall leading to Second Floor */}
      <group position={[8, 0, 9.5]}>
        {/* Stair landing platform - solid */}
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[4, 0.25, 2.5]} />
          <meshStandardMaterial color="#6b5344" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* Stair steps - solid centered staircase */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <group key={`step-${i}`}>
            {/* Step tread */}
            <mesh position={[0, 0.25 + i * 0.4, 1.2 + i * 0.7]} receiveShadow>
              <boxGeometry args={[4, 0.12, 0.8]} />
              <meshStandardMaterial color="#7a6355" roughness={0.3} metalness={0.4} />
            </mesh>
            {/* Step riser */}
            <mesh position={[0, 0.05 + i * 0.4, 0.8 + i * 0.7]} receiveShadow>
              <boxGeometry args={[4, 0.4, 0.05]} />
              <meshStandardMaterial color="#5a4334" roughness={0.5} metalness={0.3} />
            </mesh>
          </group>
        ))}
        {/* Top landing platform on second floor - solid */}
        <mesh position={[0, 4.65, 8.7]} receiveShadow>
          <boxGeometry args={[4, 0.25, 2.5]} />
          <meshStandardMaterial color="#6b5344" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* The staircase remains open for viewing and walking. Its former
            rail meshes projected into the gallery as hanging brown beams;
            the invisible side collision footprint above still protects the
            stair edge. */}
      </group>
      
      {/* Outer boundary walls */}
      <mesh position={[-20, 2.25, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[40, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Right outer wall with hallway opening (z=-2.5 to 2.5, 5 units wide) */}
      {/* Upper section (z: 2.5 to 20) */}
      <mesh position={[20, 2.25, 11.25]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[17.5, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Lower section (z: -20 to -2.5) */}
      <mesh position={[20, 2.25, -11.25]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[17.5, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>

      {/* End walls close the unfinished openings at the two corners of the
          passage. The full x=10..20 side space remains open for visitors. */}
      <mesh position={[15, 4.25, -20]} receiveShadow>
        <boxGeometry args={[10, 8.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      <mesh position={[15, 4.25, 20]} receiveShadow>
        <boxGeometry args={[10, 8.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>

      {/* New Gallery Room - Extended Hallway */}
      {/* Right wall */}
      <mesh position={[30, 2.25, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[40, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Back wall */}
      <mesh position={[25, 2.25, -20]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Front wall */}
      <mesh position={[25, 2.25, 20]} receiveShadow>
        <boxGeometry args={[10, 4.5, 1]} />
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </mesh>
      {/* Ceiling lights */}
      {[0, -10, 10].map((z) => (
        <group key={`new-room-light-${z}`}>
          <mesh position={[25, 4.3, z]}>
            <cylinderGeometry args={[0.3, 0.3, 0.1, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}
      {/* Corridor ceiling lights */}
      {[0, -10, 10].map((z) => (
        <group key={`corridor-light-${z}`}>
          <mesh position={[15, 4.3, z]}>
            <cylinderGeometry args={[0.3, 0.3, 0.1, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}

      {/* All wall crowns and baseboards are generated from one shared segment
          list. Doorways and passage openings stay untrimmed by definition. */}
      {WALL_DECORATIONS.map((wall) => (
        <WallDecoration key={wall.id} {...wall} />
      ))}

      {/* Wall Sconces - Main Hall Left Wall */}
      {[-4, 0, 4].map((z) => (
        <group key={`sconce-left-${z}`}>
          <mesh position={[-9.4, 2.5, z]}>
            <boxGeometry args={[0.1, 0.4, 0.3]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[-9.35, 2.5, z]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      
      {/* Wall Sconces - Main Hall Right Wall */}
      {/* Removed center light at z=0 because it blocks the passage */}
      {[-4, 4].map((z) => (
        <group key={`sconce-right-${z}`}>
          <mesh position={[9.4, 2.5, z]}>
            <boxGeometry args={[0.1, 0.4, 0.3]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[9.35, 2.5, z]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      
      {/* Wall Sconces - North Room */}
      {[-14, -6].map((x) => (
        <group key={`sconce-north-${x}`}>
          <mesh position={[x, 2.5, -19.4]}>
            <boxGeometry args={[0.3, 0.4, 0.1]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[x, 2.5, -19.35]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      
      {/* Wall Sconces - South Room */}
      {[-14, -6].map((x) => (
        <group key={`sconce-south-${x}`}>
          <mesh position={[x, 2.5, 19.4]}>
            <boxGeometry args={[0.3, 0.4, 0.1]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[x, 2.5, 19.35]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}

      {/* Small lights in the gaps between the new and existing frames. */}
      {[-6.5, 6.5].map((z) => (
        <group key={`sconce-main-left-gap-${z}`}>
          <mesh position={[-9.4, 2.5, z]}>
            <boxGeometry args={[0.1, 0.4, 0.3]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[-9.35, 2.5, z]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      {[-6.5, 6.5].map((z) => (
        <group key={`sconce-main-right-gap-${z}`}>
          <mesh position={[9.4, 2.5, z]}>
            <boxGeometry args={[0.1, 0.4, 0.3]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[9.35, 2.5, z]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      {[-10, 10].map((z) => (
        <group key={`sconce-passage-gap-${z}`}>
          <mesh position={[19.4, 2.5, z]}>
            <boxGeometry args={[0.1, 0.4, 0.3]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[19.35, 2.5, z]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      {[-5, 5].map((z) => (
        <group key={`sconce-new-room-gap-${z}`}>
          <mesh position={[29.4, 2.5, z]}>
            <boxGeometry args={[0.1, 0.4, 0.3]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[29.35, 2.5, z]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
          </mesh>
        </group>
      ))}
      {[-19.4, 19.4].map((z) => (
        <group key={`sconce-new-room-end-gap-${z}`}>
          {[23.5, 26.5].map((x) => (
            <group key={`sconce-new-room-end-gap-${z}-${x}`}>
              <mesh position={[x, 2.5, z]}>
                <boxGeometry args={[0.3, 0.4, 0.1]} />
                <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.6} />
              </mesh>
              <mesh position={[x, 2.5, z + (z < 0 ? 0.05 : -0.05)]}>
                <sphereGeometry args={[0.15, 16, 16]} />
                <meshStandardMaterial color="#fff5e6" emissive="#fff5e6" emissiveIntensity={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* A small set of real lights fills the frame gaps without exceeding the
          WebGL light budget. The remaining sconces stay visibly emissive. */}
      {[
        [-9.2, 2.5, -6.5],
        [9.2, 2.5, 6.5],
        [19.2, 2.5, -10],
        [29.2, 2.5, 5],
        [23.5, 2.5, -19.2],
        [26.5, 2.5, 19.2],
      ].map((position, index) => (
        <pointLight
          key={`gap-light-${index}`}
          position={position}
          intensity={0.35}
          distance={6}
          color="#fff5e6"
        />
      ))}
      
      {/* Pillars at corridor openings */}
      {[-4.5, 4.5].map((x) => (
        <group key={`pillar-north-${x}`}>
          <mesh position={[x, 2, -10]}>
            <cylinderGeometry args={[0.25, 0.3, 4, 16]} />
            <meshStandardMaterial color="#f5f5f5" roughness={0.6} />
          </mesh>
          <mesh position={[x, 4.3, -10]}>
            <cylinderGeometry args={[0.35, 0.25, 0.25, 16]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.5} />
          </mesh>
          <mesh position={[x, -0.1, -10]}>
            <cylinderGeometry args={[0.35, 0.25, 0.25, 16]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.5} />
          </mesh>
        </group>
      ))}
      {[-4.5, 4.5].map((x) => (
        <group key={`pillar-south-${x}`}>
          <mesh position={[x, 2, 10]}>
            <cylinderGeometry args={[0.25, 0.3, 4, 16]} />
            <meshStandardMaterial color="#f5f5f5" roughness={0.6} />
          </mesh>
          <mesh position={[x, 4.3, 10]}>
            <cylinderGeometry args={[0.35, 0.25, 0.25, 16]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.5} />
          </mesh>
          <mesh position={[x, -0.1, 10]}>
            <cylinderGeometry args={[0.35, 0.25, 0.25, 16]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Artworks with enhanced frames and spotlights */}
      {artworks.map((artwork, artworkIndex) => (
        <group
          key={artwork.id}
          ref={(node) => {
            if (node) artworkRefs.current.set(artwork.id, node)
            else artworkRefs.current.delete(artwork.id)
          }}
          position={artwork.position}
          rotation={artwork.rotation}
          onClick={(event) => {
            event.stopPropagation()
            if (!controlsPausedRef.current && isArtworkInteractable(artwork)) {
              onArtworkSelect?.(artwork.id)
            }
          }}
        >
          {/* Each frame has its own soft display light so artwork remains
              readable even in the darker rooms and passageways. */}
          <pointLight
            position={[0, 0, 1.1]}
            intensity={0.9}
            distance={4.5}
            decay={2}
            color="#fff4df"
          />
          
          {/* Outer ornate frame */}
          <mesh position={[0, 0, -0.15]}>
            <boxGeometry args={[2.4, 2.4, 0.15]} />
            <meshStandardMaterial color="#2a1810" roughness={0.4} metalness={0.3} />
          </mesh>
          {/* Inner gold trim */}
          <mesh position={[0, 0, -0.08]}>
            <boxGeometry args={[2.3, 2.3, 0.05]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.7} />
          </mesh>
          {/* Canvas with shadow */}
          <mesh position={[0, 0, -0.05]}>
            <planeGeometry args={[2, 2]} />
            <meshBasicMaterial map={artworkTextures[artworkIndex]} toneMapped={false} />
          </mesh>
          {/* Glass effect */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[2, 2]} />
            <meshStandardMaterial 
              color="#ffffff" 
              transparent={true} 
              opacity={0.1} 
              roughness={0} 
              metalness={0.9}
            />
          </mesh>
          {/* Title plate with brass look */}
          <mesh position={[0, -1.4, 0.1]}>
            <boxGeometry args={[1.8, 0.25, 0.08]} />
            <meshStandardMaterial color="#b8860b" roughness={0.3} metalness={0.6} />
          </mesh>
          <Text
            position={[0, -1.4, 0.16]}
            fontSize={0.14}
            maxWidth={1.65}
            lineHeight={1}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color="#fff4cf"
          >
            {artwork.title}
          </Text>
          {/* Wall shadow behind artwork */}
          <mesh position={[0, 0, -0.2]}>
            <planeGeometry args={[2.5, 2.5]} />
            <meshStandardMaterial color="#000000" transparent opacity={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export default GalleryRoom
