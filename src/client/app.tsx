import { Canvas } from '@react-three/fiber'
import { Scene } from './components/canvas/scene'
import { useStore } from './store/store'
import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { graveApi } from './api/client'

const MOCK_GRAVES = [
  { id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'The genesis block remains eternal.', date: '2009-01-03', position: [0, 5, 0] as [number, number, number] },
  { id: '0x13F29F2E', name: 'Digital Soul #1', epitaph: 'In memory of lost data.', date: '2024-01-01', position: [30, 8, -20] as [number, number, number] }
];

function App() {
  const { setGraves, selectedGrave, ritualStage } = useStore()
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    const fetchGraves = async () => {
      try {
        const data = await graveApi.list()
        setGraves(data)
        setIsOffline(false)
      } catch (e) {
        console.warn('Backend offline, using mock data.')
        setGraves(MOCK_GRAVES)
        setIsOffline(true)
      }
    }
    fetchGraves()
  }, [setGraves])

  return (
    <main className="graveyard-shell w-screen h-screen overflow-hidden bg-black relative">
      {/* 3D Canvas */}
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        camera={{ position: [50, 70, 50], fov: 35 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping
        }}
      >
        <Scene />
      </Canvas>

      {/* Brand — top left */}
      <header className="fixed top-7 left-7 z-50 pointer-events-none flex items-start gap-4">
        <div className="brand-sigil" aria-hidden="true">0×</div>
        <div>
        <h1 className="font-mono text-[28px] font-bold tracking-[-1px] text-white leading-none">
          0xRIP
        </h1>
        <div className="text-[#666] text-[9px] font-mono tracking-[3px] uppercase mt-2">
          DIGITAL GRAVEYARD · LOCAL SIGNAL
        </div>
        </div>
      </header>

      <aside className="signal-readout fixed top-8 right-8 z-50 pointer-events-none text-right font-mono" aria-live="polite">
        <div className="text-[#3f3f3f] text-[9px] tracking-[2px]">SIGNAL / {isOffline ? 'SEVERED' : 'STABLE'}</div>
        <div className="text-[#777] text-[10px] mt-1">{selectedGrave ? selectedGrave.id : 'NO SOUL SELECTED'}</div>
      </aside>

      <nav className="ritual-arc fixed bottom-7 left-1/2 -translate-x-1/2 z-50 pointer-events-none" aria-label="Ritual arc">
        {['ARRIVE', 'BURY', 'SUMMON', 'DREAM', 'LEAVE'].map((stage, index) => (
          <span key={stage} className={ritualStage === stage.toLowerCase() ? 'is-current' : ''}>
            <i>{String(index + 1).padStart(2, '0')}</i>{stage}
          </span>
        ))}
      </nav>

      <div className="frame-corners fixed inset-4 z-40 pointer-events-none" aria-hidden="true" />

      {/* Offline indicator */}
      {isOffline && (
        <div className="fixed top-[54px] right-8 z-50 text-[#ff4444] text-[9px] font-mono tracking-[2px]">
          OFFLINE
        </div>
      )}

    </main>
  )
}

export default App
