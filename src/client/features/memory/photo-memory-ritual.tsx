import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { WORLD_PALETTE } from '../../components/canvas/palette'
import { graveWorldPosition } from '../../components/canvas/world-layout'
import { useStore } from '../../store/store'
import { photoMemoryFrame } from './model'

declare global {
  interface Window {
    __RIP_VISUAL_TEST__?: { freezePhotoMemory: boolean }
  }
}

const PHOTO_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PHOTO_FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uReveal;
  uniform float uOpacity;
  uniform float uImageAspect;
  varying vec2 vUv;

  void main() {
    vec2 photoUv = vUv;
    const float planeAspect = 1.5;
    if (uImageAspect > planeAspect) {
      photoUv.x = (photoUv.x - 0.5) * planeAspect / uImageAspect + 0.5;
    } else {
      photoUv.y = (photoUv.y - 0.5) * uImageAspect / planeAspect + 0.5;
    }
    vec4 source = texture2D(uMap, photoUv);
    float gray = dot(source.rgb, vec3(0.299, 0.587, 0.114));
    vec3 paper = vec3(gray) * vec3(1.0, 0.955, 0.88);
    float raster = 0.965 + sin((vUv.y + uTime * 0.025) * 720.0) * 0.035;
    float edge = step(0.014, vUv.x) * step(0.014, vUv.y)
      * step(vUv.x, 0.986) * step(vUv.y, 0.986);
    float reveal = 1.0 - smoothstep(uReveal, uReveal + 0.075, vUv.y);
    float flare = smoothstep(0.035, 0.0, abs(vUv.y - uReveal));
    vec3 color = paper * raster + vec3(0.85, 0.30, 0.20) * flare * 0.4;
    gl_FragColor = vec4(color, source.a * edge * reveal * uOpacity);
  }
`

interface ShardDatum {
  angle: number
  height: number
  phase: number
  size: number
}

function seededValue(seed: number) {
  const value = Math.sin(seed * 91.733) * 43758.5453
  return value - Math.floor(value)
}

function createParticlePositions(count: number) {
  const positions = new Float32Array(count * 3)
  for (let index = 0; index < count; index += 1) {
    const radius = 1.5 + seededValue(index + 1) * 3.8
    const angle = seededValue(index + 41) * Math.PI * 2
    const height = (seededValue(index + 97) - 0.5) * 5.2
    positions[index * 3] = Math.cos(angle) * radius
    positions[index * 3 + 1] = height
    positions[index * 3 + 2] = Math.sin(angle) * radius
  }
  return positions
}

export function PhotoMemoryRitual() {
  const { graves, memoryRitual, completePhotoMemory } = useStore()
  const root = useRef<THREE.Group>(null)
  const card = useRef<THREE.Group>(null)
  const particles = useRef<THREE.Points>(null)
  const beamMaterial = useRef<THREE.MeshBasicMaterial>(null)
  const ringMaterials = useRef<Array<THREE.MeshBasicMaterial | null>>([])
  const shardRefs = useRef<Array<THREE.Mesh | null>>([])
  const elapsed = useRef(0)
  const completed = useRef(false)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const position = memoryRitual ? graveWorldPosition(graves, memoryRitual.graveId) : null
  const fallbackTexture = useMemo(() => {
    const data = new Uint8Array([214, 207, 194, 255])
    const texture = new THREE.DataTexture(data, 1, 1)
    texture.needsUpdate = true
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  const photoMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: fallbackTexture },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uOpacity: { value: 0 },
      uImageAspect: { value: 1 },
    },
    vertexShader: PHOTO_VERTEX_SHADER,
    fragmentShader: PHOTO_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }), [fallbackTexture])
  const particlesPositions = useMemo(() => createParticlePositions(220), [])
  const shards = useMemo<ShardDatum[]>(() => Array.from({ length: 18 }, (_, index) => ({
    angle: (index / 18) * Math.PI * 2,
    height: (seededValue(index + 12) - 0.5) * 3.6,
    phase: seededValue(index + 70) * Math.PI * 2,
    size: 0.28 + seededValue(index + 120) * 0.72,
  })), [])

  useEffect(() => {
    elapsed.current = 0
    completed.current = false
    if (!memoryRitual) return
    const texture = new THREE.Texture(memoryRitual.previewImage)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    photoMaterial.uniforms.uMap.value = texture
    photoMaterial.uniforms.uImageAspect.value = memoryRitual.previewImage.naturalWidth
      / Math.max(1, memoryRitual.previewImage.naturalHeight)
    return () => {
      texture.dispose()
      photoMaterial.uniforms.uMap.value = fallbackTexture
    }
  }, [fallbackTexture, memoryRitual, photoMaterial])

  useFrame(({ clock, camera, invalidate }, delta) => {
    if (!memoryRitual || !root.current || !card.current || completed.current) return
    const freezeForVisualTest = window.__RIP_VISUAL_TEST__?.freezePhotoMemory === true
    if (!freezeForVisualTest) elapsed.current += delta * (reducedMotion ? 2.4 : 1)
    const frame = photoMemoryFrame(freezeForVisualTest ? 1.44 : elapsed.current)
    const time = clock.elapsedTime
    const scale = Math.max(0.001, frame.cardScale)

    root.current.visible = frame.phase !== 'complete'
    root.current.rotation.y = 0
    card.current.quaternion.copy(camera.quaternion)
    card.current.scale.setScalar(scale)
    card.current.rotation.z = Math.sin(time * 0.7) * 0.025 * (1 - frame.collapse)
    photoMaterial.uniforms.uTime.value = time
    photoMaterial.uniforms.uReveal.value = frame.reveal
    photoMaterial.uniforms.uOpacity.value = frame.cardOpacity

    if (particles.current) {
      particles.current.rotation.y = time * 0.22
      particles.current.rotation.z = time * -0.08
      particles.current.scale.setScalar(Math.max(0.001, 1 - frame.collapse))
      const material = particles.current.material as THREE.PointsMaterial
      material.opacity = frame.orbitOpacity * 0.78
    }
    if (beamMaterial.current) beamMaterial.current.opacity = frame.orbitOpacity * (0.18 + frame.collapse * 0.72)
    ringMaterials.current.forEach((material, index) => {
      if (!material) return
      material.opacity = frame.orbitOpacity * (0.34 - index * 0.07)
    })
    shardRefs.current.forEach((shard, index) => {
      if (!shard) return
      const datum = shards[index]
      const angle = datum.angle + time * (0.28 + (index % 3) * 0.035)
      const radius = frame.fragmentRadius * (0.82 + datum.size * 0.18)
      shard.position.set(
        Math.cos(angle) * radius,
        datum.height * (1 - frame.collapse) + Math.sin(time + datum.phase) * 0.18,
        Math.sin(angle) * radius,
      )
      shard.rotation.set(angle * 0.3, -angle, datum.phase)
      shard.scale.setScalar(Math.max(0.001, frame.orbitOpacity * (1 - frame.collapse)))
    })
    ringMaterials.current.forEach((_material, index) => {
      const ring = root.current?.getObjectByName(`memory-ring-${index}`)
      if (!ring) return
      const pulse = 1 + frame.groundPulse * (0.8 + index * 0.35)
      ring.scale.setScalar(pulse)
    })

    if (frame.phase === 'complete' && !freezeForVisualTest) {
      completed.current = true
      completePhotoMemory(memoryRitual.id)
      return
    }
    if (reducedMotion) invalidate()
  })

  useEffect(() => () => {
    fallbackTexture.dispose()
    photoMaterial.dispose()
  }, [fallbackTexture, photoMaterial])

  if (!memoryRitual || !position) return null

  return (
    <group ref={root} position={[position[0], position[1] + 4.4, position[2]]}>
      <group ref={card}>
        <mesh position={[0, 0, -0.035]} renderOrder={4}>
          <planeGeometry args={[4.82, 3.287, 1, 1]} />
          <meshBasicMaterial color={WORLD_PALETTE.stoneLight} transparent opacity={0.86} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0, -0.018]} renderOrder={4}>
          <planeGeometry args={[4.6, 3.067, 1, 1]} />
          <meshBasicMaterial color={WORLD_PALETTE.ink} transparent opacity={0.96} depthWrite={false} />
        </mesh>
        <mesh renderOrder={5}>
          <planeGeometry args={[4.6, 3.067, 1, 1]} />
          <primitive object={photoMaterial} attach="material" />
        </mesh>
      </group>
      <mesh position={[0, -2.25, 0]}>
        <cylinderGeometry args={[0.025, 0.1, 4.2, 8, 1, true]} />
        <meshBasicMaterial ref={beamMaterial} color={WORLD_PALETTE.signalLight} transparent opacity={0} depthWrite={false} />
      </mesh>
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          name={`memory-ring-${index}`}
          position={[0, -4.25, 0]}
          rotation={[-Math.PI / 2, 0, index * 0.4]}
        >
          <ringGeometry args={[1.1 + index * 0.48, 1.14 + index * 0.48, 64]} />
          <meshBasicMaterial
            ref={(material) => { ringMaterials.current[index] = material }}
            color={index === 0 ? WORLD_PALETTE.signalLight : WORLD_PALETTE.stoneLight}
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {shards.map((datum, index) => (
        <mesh key={index} ref={(mesh) => { shardRefs.current[index] = mesh }}>
          <boxGeometry args={[0.045, datum.size, 0.18]} />
          <meshBasicMaterial
            color={index % 4 === 0 ? WORLD_PALETTE.signalLight : WORLD_PALETTE.stoneLight}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      ))}
      <points ref={particles}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlesPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={WORLD_PALETTE.stoneLight}
          size={0.055}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
    </group>
  )
}
