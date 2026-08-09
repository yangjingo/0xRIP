import { CameraControls } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { useThree } from '@react-three/fiber'
import { useStore } from '../../store/store'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { AgentNpc } from './agent-npc'
import { Grave } from './grave'
import { Ghost } from './ghost'
import { ImpossibleMonument } from './monument'
import { WORLD_PALETTE } from './palette'
import { shrinePosition } from './world-layout'
import { WebGLTerminal } from '../../features/terminal/webgl-terminal'
import { PhotoMemoryDropTarget } from '../../features/memory/photo-drop-target'
import { PhotoMemoryRitual } from '../../features/memory/photo-memory-ritual'

export const Scene = () => {
  const { graves } = useStore()
  const activeCamera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const worldCamera = useRef(activeCamera)
  const cameraControlRef = useRef<CameraControls>(null)

  useEffect(() => {
    const camera = worldCamera.current
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = size.width < 700 ? 13 : 30
      camera.updateProjectionMatrix()
    }
    const targetX = size.width < 700 ? -7 : -3
    cameraControlRef.current?.setLookAt(34, 30, 34, targetX, 4, -1, false)
    invalidate()
  }, [invalidate, size.width])

  return (
    <>
      <color attach="background" args={[WORLD_PALETTE.void]} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.void, 0.012]} />

      <CameraControls ref={cameraControlRef} camera={worldCamera.current} enabled={false} />

      <hemisphereLight args={[WORLD_PALETTE.stoneLight, WORLD_PALETTE.void, 1.4]} />
      <directionalLight position={[-24, 42, 30]} intensity={2.2} color="#fff2dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-32} shadow-camera-right={32}
        shadow-camera-top={32} shadow-camera-bottom={-32} shadow-bias={-0.0002} />
      <directionalLight position={[28, 12, -24]} intensity={0.7} color={WORLD_PALETTE.signalLight} />

      <ImpossibleMonument />

      {graves.map((grave, index) => {
        const position = shrinePosition(index)
        return (
          <group key={grave.id}>
            <Grave data={grave} position={position} />
            <AgentNpc grave={grave} home={position} index={index} />
          </group>
        )
      })}
      <Ghost />
      <PhotoMemoryDropTarget />
      <PhotoMemoryRitual />

      <WebGLTerminal />

      <EffectComposer>
        <Bloom luminanceThreshold={1.15} luminanceSmoothing={0.08} intensity={0.42} radius={0.22} />
      </EffectComposer>
    </>
  )
}
