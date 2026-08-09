import { Canvas } from '@react-three/fiber'
import { Scene } from './components/canvas/scene'
import { useStore } from './store/store'
import { useEffect } from 'react'
import * as THREE from 'three'
import { graveApi } from './api/client'

const MOCK_GRAVES = [
  { id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'The genesis block remains eternal.', date: '2009-01-03', position: [0, 5, 0] as [number, number, number] },
  { id: '0x13F29F2E', name: 'Digital Soul #1', epitaph: 'In memory of lost data.', date: '2024-01-01', position: [30, 8, -20] as [number, number, number] }
]

function App() {
  const { setGraves, setConnectionStatus } = useStore()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const fetchGraves = async () => {
      try {
        const data = await graveApi.list()
        setGraves(data)
        setConnectionStatus('STABLE')
      } catch (e) {
        console.warn('Backend offline, using mock data.')
        setGraves(MOCK_GRAVES)
        setConnectionStatus('SEVERED')
      }
    }
    fetchGraves()
  }, [setConnectionStatus, setGraves])

  return (
    <Canvas
      aria-label="0xRIP WebGL terminal graveyard"
      role="application"
      tabIndex={0}
      dpr={reducedMotion ? 1 : [1, 2]}
      frameloop={reducedMotion ? 'demand' : 'always'}
      orthographic
      shadows={{ type: THREE.PCFShadowMap }}
      camera={{ position: [34, 30, 34], zoom: 30, near: 0.1, far: 220 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
    >
      <Scene />
    </Canvas>
  )
}

export default App
