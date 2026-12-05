import { useEffect, useRef } from 'react'
import './MobileControls.css'

function MobileControls({ inputRef }) {
  const joystickRef = useRef(null)
  const knobRef = useRef(null)
  const joystickPointer = useRef(null)
  const cameraPointer = useRef(null)

  const resetJoystick = () => {
    joystickPointer.current = null
    inputRef.current.moveX = 0
    inputRef.current.moveY = 0
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(-50%, -50%)'
    }
  }

  const updateJoystick = (event) => {
    if (!joystickRef.current || joystickPointer.current !== event.pointerId) return

    const bounds = joystickRef.current.getBoundingClientRect()
    const centerX = bounds.left + bounds.width / 2
    const centerY = bounds.top + bounds.height / 2
    const maxOffset = Math.min(bounds.width, bounds.height) * 0.32
    const dx = event.clientX - centerX
    const dy = event.clientY - centerY
    const distance = Math.hypot(dx, dy)
    const scale = distance > maxOffset ? maxOffset / distance : 1
    const offsetX = dx * scale
    const offsetY = dy * scale

    inputRef.current.moveX = offsetX / maxOffset
    inputRef.current.moveY = offsetY / maxOffset
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(-50%, -50%) translate(${offsetX}px, ${offsetY}px)`
    }
  }

  const handleJoystickDown = (event) => {
    event.preventDefault()
    event.stopPropagation()
    joystickPointer.current = event.pointerId
    joystickRef.current?.setPointerCapture(event.pointerId)
    updateJoystick(event)
  }

  const handleJoystickUp = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (joystickPointer.current === event.pointerId) resetJoystick()
  }

  const handleCameraPointerDown = (event) => {
    if (cameraPointer.current) return
    event.preventDefault()
    cameraPointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleCameraPointerMove = (event) => {
    const activePointer = cameraPointer.current
    if (!activePointer || activePointer.id !== event.pointerId) return

    event.preventDefault()
    inputRef.current.lookDeltaX += event.clientX - activePointer.x
    inputRef.current.lookDeltaY += event.clientY - activePointer.y
    activePointer.moved = activePointer.moved || Math.hypot(
      event.clientX - activePointer.startX,
      event.clientY - activePointer.startY
    ) > 8
    activePointer.x = event.clientX
    activePointer.y = event.clientY
  }

  const handleCameraPointerUp = (event) => {
    const activePointer = cameraPointer.current
    if (activePointer?.id !== event.pointerId) return
    event.preventDefault()
    if (event.type !== 'pointercancel' && !activePointer.moved) {
      inputRef.current.tapX = event.clientX
      inputRef.current.tapY = event.clientY
      inputRef.current.tapRequested = true
    }
    cameraPointer.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleJump = (event) => {
    event.preventDefault()
    event.stopPropagation()
    inputRef.current.jumpRequested = true
  }

  useEffect(() => () => {
    resetJoystick()
    cameraPointer.current = null
    inputRef.current.lookDeltaX = 0
    inputRef.current.lookDeltaY = 0
    inputRef.current.jumpRequested = false
    inputRef.current.tapRequested = false
  }, [inputRef])

  return (
    <div className="mobile-controls" onContextMenu={(event) => event.preventDefault()}>
      <div
        className="mobile-camera-surface"
        aria-label="Drag to look around"
        onPointerDown={handleCameraPointerDown}
        onPointerMove={handleCameraPointerMove}
        onPointerUp={handleCameraPointerUp}
        onPointerCancel={handleCameraPointerUp}
      />

      <div
        ref={joystickRef}
        className="mobile-joystick"
        onPointerDown={handleJoystickDown}
        onPointerMove={updateJoystick}
        onPointerUp={handleJoystickUp}
        onPointerCancel={handleJoystickUp}
      >
        <div ref={knobRef} className="mobile-joystick-knob" />
        <span className="mobile-control-label">JOYSTICK</span>
      </div>

      <button
        type="button"
        className="mobile-jump-button"
        aria-label="Jump"
        onPointerDown={handleJump}
      >
        <span aria-hidden="true">↑</span>
        <small>JUMP</small>
      </button>
    </div>
  )
}

export default MobileControls
