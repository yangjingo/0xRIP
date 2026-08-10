import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { useStore } from '../../store/store'
import { AgentNpc } from './agent-npc'
import { Grave } from './grave'
import { Ghost } from './ghost'
import { ImpossibleMonument } from './monument'
import { WORLD_PALETTE } from './palette'
import { shrinePosition } from './world-layout'
import { WebGLTerminal } from '../../features/terminal/webgl-terminal'
import { PhotoMemoryDropTarget } from '../../features/memory/photo-drop-target'
import { PhotoMemoryRitual } from '../../features/memory/photo-memory-ritual'
import { WorldCamera } from './world-camera'

export const Scene = () => {
  const { graves } = useStore()

  return (
    <>
      <color attach="background" args={[WORLD_PALETTE.void]} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.void, 0.012]} />

      <WorldCamera />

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
