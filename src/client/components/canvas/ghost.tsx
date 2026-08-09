import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useStore } from '../../store/store'
import * as THREE from 'three'
import { WORLD_PALETTE } from './palette'
import { graveWorldPosition } from './world-layout'

export const Ghost = () => {
  const groupRef = useRef<THREE.Group>(null)
  const { graves, selectedGrave, ritualStage } = useStore()
  const targetPos = useRef(new THREE.Vector3())

  useEffect(() => {
    if (selectedGrave) {
      const position = graveWorldPosition(graves, selectedGrave.id)
      if (!position) return
      targetPos.current.set(
        position[0],
        position[1] + 4.2,
        position[2],
      )
    }
  }, [graves, selectedGrave])

  useFrame((state) => {
    if (!groupRef.current) return
    const desired = targetPos.current.clone()
    desired.y += Math.sin(state.clock.elapsedTime * 1.6) * 0.22
    groupRef.current.position.lerp(desired, 0.045)
    groupRef.current.rotation.y += 0.006
  })

  if (!selectedGrave || !['summon', 'dream'].includes(ritualStage)) return null

  return (
    <group ref={groupRef}>
      <mesh>
        <octahedronGeometry args={[0.58, 0]} />
        <meshStandardMaterial color={WORLD_PALETTE.ink} emissive={WORLD_PALETTE.signal} emissiveIntensity={0.5} roughness={0.45} flatShading />
      </mesh>
      <mesh>
        <octahedronGeometry args={[1.05, 0]} />
        <meshBasicMaterial color={WORLD_PALETTE.signalLight} wireframe transparent opacity={0.34} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.5, 48]} />
        <meshBasicMaterial color={WORLD_PALETTE.signal} transparent opacity={0.6} />
      </mesh>
    </group>
  )
}
