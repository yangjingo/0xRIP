import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useStore } from '../../store/store'
import { nearestAuthoredView, worldViewReadout } from './camera-model'

const DESKTOP_TARGET = new THREE.Vector3(-3, 4, -1)
const PORTRAIT_TARGET = new THREE.Vector3(-7, 4, -1)

export function WorldCamera() {
  const controls = useRef<CameraControlsImpl>(null)
  const lastPublishedAt = useRef(0)
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const terminalOpen = useStore((state) => state.terminalOpen)
  const setWorldView = useStore((state) => state.setWorldView)
  const portrait = size.width < 700
  const baseZoom = 30

  const publishView = useCallback((throttled = false) => {
    const active = controls.current
    if (!active || !(camera instanceof THREE.OrthographicCamera)) return
    const now = performance.now()
    if (throttled && now - lastPublishedAt.current < 120) return
    lastPublishedAt.current = now
    setWorldView(worldViewReadout(active.azimuthAngle, camera.zoom, baseZoom))
    invalidate()
  }, [baseZoom, camera, invalidate, setWorldView])

  const resetView = useCallback((animated = true) => {
    const active = controls.current
    if (!active || !(camera instanceof THREE.OrthographicCamera)) return
    const target = portrait ? PORTRAIT_TARGET : DESKTOP_TARGET
    const position = new THREE.Vector3(target.x + 35, target.y + 26, target.z + 35)
    void active.normalizeRotations().setLookAt(
      position.x, position.y, position.z,
      target.x, target.y, target.z,
      animated,
    )
    if (animated) {
      void active.zoomTo(baseZoom, true)
    } else {
      void active.zoomTo(baseZoom, false)
      active.update(0)
      camera.zoom = baseZoom
      camera.updateProjectionMatrix()
    }
    publishView()
  }, [baseZoom, camera, portrait, publishView])

  useEffect(() => {
    const active = controls.current
    if (!active) return
    const action = CameraControlsImpl.ACTION
    active.mouseButtons.left = action.ROTATE
    active.mouseButtons.middle = action.ZOOM
    active.mouseButtons.right = action.NONE
    active.mouseButtons.wheel = action.ZOOM
    active.touches.one = action.TOUCH_ROTATE
    active.touches.two = action.TOUCH_ZOOM
    active.touches.three = action.NONE
    resetView(false)
  }, [resetView])

  useEffect(() => {
    const onReset = () => resetView(true)
    window.addEventListener('rip:camera-reset', onReset)
    return () => window.removeEventListener('rip:camera-reset', onReset)
  }, [resetView])

  useEffect(() => {
    canvas.style.cursor = terminalOpen ? 'default' : 'grab'
  }, [canvas, terminalOpen])

  const settleView = useCallback(() => {
    const active = controls.current
    if (!active) return
    const snap = nearestAuthoredView(active.azimuthAngle)
    if (snap.aligned && Math.abs(snap.delta) > 0.001) {
      void active.rotateAzimuthTo(snap.azimuth, true)
    }
    publishView()
  }, [publishView])

  return (
    <CameraControls
      ref={controls}
      camera={camera}
      enabled={!terminalOpen}
      minPolarAngle={Math.PI * 0.23}
      maxPolarAngle={Math.PI * 0.43}
      minZoom={portrait ? 13 : 18}
      maxZoom={72}
      azimuthRotateSpeed={0.72}
      polarRotateSpeed={0.54}
      dollySpeed={0.78}
      dollyToCursor
      smoothTime={0.18}
      draggingSmoothTime={0.08}
      onControlStart={() => { canvas.style.cursor = 'grabbing' }}
      onControlEnd={() => {
        canvas.style.cursor = 'grab'
        settleView()
      }}
      onUpdate={() => publishView(true)}
      onRest={() => publishView()}
    />
  )
}
