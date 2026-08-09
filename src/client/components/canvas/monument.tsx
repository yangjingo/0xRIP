import { WORLD_PALETTE } from './palette'

interface BlockProps {
  position: [number, number, number]
  scale: [number, number, number]
  light?: boolean
}

function StoneBlock({ position, scale, light = false }: BlockProps) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial
        color={light ? WORLD_PALETTE.stoneLight : WORLD_PALETTE.stone}
        roughness={0.88}
        metalness={0.02}
      />
    </mesh>
  )
}

function Stairway({
  origin,
  direction = 1,
  count = 7,
}: {
  origin: [number, number, number]
  direction?: 1 | -1
  count?: number
}) {
  return (
    <group>
      {Array.from({ length: count }, (_, index) => (
        <StoneBlock
          key={index}
          position={[
            origin[0] + direction * index * 0.72,
            origin[1] + index * 0.34,
            origin[2],
          ]}
          scale={[0.78, 0.34, 2.4]}
          light={index % 3 === 0}
        />
      ))}
    </group>
  )
}

function SignalInlay({ position, rotation = [0, 0, 0] }: {
  position: [number, number, number]
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={[0.16, 0.04, 2.4]} />
      <meshBasicMaterial color={WORLD_PALETTE.signal} />
    </mesh>
  )
}

/**
 * An original impossible memorial assembled for the fixed isometric camera.
 * Several bridge ends align in screen space while remaining disconnected in 3D.
 */
export function ImpossibleMonument() {
  return (
    <group position={[-3, 0, 0]}>
      <StoneBlock position={[0, -0.8, 0]} scale={[22, 1.4, 20]} />
      <StoneBlock position={[-7, 1.1, 4]} scale={[7, 2.2, 7]} light />
      <StoneBlock position={[6, 2, -4]} scale={[6, 4, 6]} />
      <StoneBlock position={[-2, 4.5, -10]} scale={[5, 9, 5]} light />
      <StoneBlock position={[10, 1.2, 8]} scale={[5, 2.4, 5]} />
      <StoneBlock position={[-13, 3.2, -8]} scale={[4, 6.4, 4]} />
      <StoneBlock position={[13, 4.8, -12]} scale={[4, 9.6, 4]} light />

      <Stairway origin={[-12, 1.4, 4]} count={8} />
      <Stairway origin={[1.6, 4.3, -4]} direction={-1} count={7} />
      <Stairway origin={[3.2, 1.4, 8]} count={7} />

      {/* Two bridges visually meet from the isometric camera but occupy different depths. */}
      <StoneBlock position={[-5.2, 5.8, -6.5]} scale={[7.8, 0.55, 1.5]} light />
      <StoneBlock position={[3.4, 5.8, -3]} scale={[7.8, 0.55, 1.5]} />
      <SignalInlay position={[-5.2, 6.1, -6.5]} />
      <SignalInlay position={[3.4, 6.1, -3]} />

      {/* Portal frame and suspended destination. */}
      <StoneBlock position={[1, 8.6, -11]} scale={[1.2, 7, 1.2]} />
      <StoneBlock position={[-5, 8.6, -11]} scale={[1.2, 7, 1.2]} />
      <StoneBlock position={[-2, 12.1, -11]} scale={[7.2, 1.1, 1.2]} light />
      <mesh position={[-2, 8.5, -10.35]}>
        <circleGeometry args={[1.4, 48]} />
        <meshBasicMaterial color={WORLD_PALETTE.void} />
      </mesh>

      {/* Counterweight column: a visual landmark and spatial puzzle cue. */}
      <mesh position={[10, 7.4, 8]} castShadow>
        <cylinderGeometry args={[1.5, 2.2, 10, 4]} />
        <meshStandardMaterial color={WORLD_PALETTE.stoneShade} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[10, 12.9, 8]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <octahedronGeometry args={[2.1, 0]} />
        <meshStandardMaterial color={WORLD_PALETTE.stoneLight} roughness={0.82} flatShading />
      </mesh>

      {/* Deep shadow islands make the world read as a suspended memorial. */}
      <mesh position={[0, -1.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[15, 23, 4]} />
        <meshBasicMaterial color={WORLD_PALETTE.voidLift} transparent opacity={0.58} />
      </mesh>
    </group>
  )
}
