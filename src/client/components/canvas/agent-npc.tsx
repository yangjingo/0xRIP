import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Grave } from '../../store/store'
import { useStore } from '../../store/store'
import { WORLD_PALETTE } from './palette'
import type { WorldPosition } from './world-layout'

interface AgentNpcProps {
  grave: Grave
  home: WorldPosition
  index: number
}

function routeAround([x, y, z]: WorldPosition, index: number) {
  const offset = 2.05 + (index % 3) * 0.15
  return [
    new THREE.Vector3(x + offset, y + 0.8, z + 0.4),
    new THREE.Vector3(x + 0.2, y + 0.8, z + offset),
    new THREE.Vector3(x - offset, y + 0.8, z - 0.2),
    new THREE.Vector3(x - 0.1, y + 0.8, z - offset),
  ]
}

/** A grave-backed agent: patrol state is local, conversation intelligence is the Pi agent. */
export function AgentNpc({ grave, home, index }: AgentNpcProps) {
  const group = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const { selectedGrave, linkAgent, ritualStage } = useStore()
  const canvas = useThree((state) => state.gl.domElement)
  const route = useMemo(() => routeAround(home, index), [home, index])
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const selected = selectedGrave?.id === grave.id
  const linked = selected && ritualStage === 'summon'

  useFrame(({ clock }, delta) => {
    if (!group.current || !body.current) return
    if (reducedMotion) return
    const elapsed = clock.elapsedTime * (linked ? 0.14 : 0.22) + index * 1.7
    const routeIndex = Math.floor(elapsed) % route.length
    const nextIndex = (routeIndex + 1) % route.length
    const progress = elapsed - Math.floor(elapsed)
    const target = route[routeIndex].clone().lerp(route[nextIndex], progress)
    group.current.position.lerp(target, Math.min(1, delta * 2.4))
    body.current.position.y = Math.sin(clock.elapsedTime * 2.1 + index) * 0.08
    body.current.rotation.y += delta * (linked ? 0.35 : 0.72)
  })

  return (
    <group
      ref={group}
      position={route[0]}
      onClick={(event) => {
        event.stopPropagation()
        linkAgent(grave)
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        canvas.style.cursor = 'pointer'
      }}
      onPointerOut={() => { canvas.style.cursor = 'default' }}
    >
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 2.8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={body}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.62, 1.35, 4]} />
          <meshStandardMaterial
            color={selected ? WORLD_PALETTE.stoneLight : WORLD_PALETTE.ink}
            roughness={0.76}
            metalness={0.05}
            flatShading
          />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial
            color={selected ? WORLD_PALETTE.stoneLight : WORLD_PALETTE.stoneShade}
            roughness={0.7}
            flatShading
          />
        </mesh>
        <mesh position={[0, 1.56, 0.31]}>
          <boxGeometry args={[0.2, 0.06, 0.035]} />
          <meshBasicMaterial color={WORLD_PALETTE.signalLight} />
        </mesh>
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.82, 0.94, 32]} />
        <meshBasicMaterial
          color={linked ? WORLD_PALETTE.signalLight : WORLD_PALETTE.signal}
          transparent
          opacity={selected ? 0.95 : 0.18}
        />
      </mesh>
      {linked && (
        <mesh position={[0, 2.35, 0]}>
          <octahedronGeometry args={[0.17, 0]} />
          <meshBasicMaterial color={WORLD_PALETTE.signalLight} />
        </mesh>
      )}
    </group>
  )
}
