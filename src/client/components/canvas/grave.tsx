import { forwardRef } from 'react'
import { useThree } from '@react-three/fiber'
import { useStore } from '../../store/store'
import type { Grave as GraveData } from '../../store/store'
import * as THREE from 'three'
import { WORLD_PALETTE } from './palette'
import type { WorldPosition } from './world-layout'

interface GraveProps { data: GraveData; position: WorldPosition }

export const Grave = forwardRef<THREE.Group, GraveProps>(({ data, position }, ref) => {
  const { selectedGrave, selectGrave } = useStore()
  const canvas = useThree((state) => state.gl.domElement)
  const isSelected = selectedGrave?.id === data.id

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => { e.stopPropagation(); selectGrave(data) }}
      onPointerOver={(e) => { e.stopPropagation(); canvas.style.cursor = 'pointer' }}
      onPointerOut={() => { canvas.style.cursor = 'default' }}
    >
      <mesh position={[0, -0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.48, 4.2]} />
        <meshStandardMaterial color={WORLD_PALETTE.stone} roughness={0.9} />
      </mesh>

      <mesh position={[0, 1.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 2.2, 1.5]} />
        <meshStandardMaterial
          color={isSelected ? WORLD_PALETTE.stoneLight : WORLD_PALETTE.stoneShade}
          roughness={0.88}
          metalness={0.02}
        />
      </mesh>

      <mesh position={[0, 2.65, 0]} castShadow>
        <octahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial
          color={isSelected ? WORLD_PALETTE.signalLight : WORLD_PALETTE.ink}
          roughness={0.75}
          flatShading
        />
      </mesh>

      <mesh position={[0, 1.1, 0.78]}>
        <boxGeometry args={[0.16, 1.1, 0.05]} />
        <meshBasicMaterial color={WORLD_PALETTE.signal} transparent opacity={isSelected ? 1 : 0.45} />
      </mesh>

      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.65, 1.82, 4]} />
        <meshBasicMaterial color={WORLD_PALETTE.signalLight} transparent opacity={isSelected ? 0.9 : 0} />
      </mesh>

      {(data.photos ?? []).slice(-3).map((_photo, index, photos) => {
        const offset = index - (photos.length - 1) / 2
        return (
          <group key={index} position={[offset * 0.46, 0.58, 1.04]} rotation={[0, 0, offset * -0.08]}>
            <mesh>
              <boxGeometry args={[0.34, 0.48, 0.045]} />
              <meshStandardMaterial
                color={WORLD_PALETTE.stoneLight}
                emissive={WORLD_PALETTE.signal}
                emissiveIntensity={isSelected ? 0.38 : 0.12}
                roughness={0.74}
              />
            </mesh>
            <mesh position={[0, 0, 0.026]}>
              <planeGeometry args={[0.22, 0.025]} />
              <meshBasicMaterial color={WORLD_PALETTE.signalLight} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
})
