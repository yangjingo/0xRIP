import { useEffect, useState } from 'react'
import { BURIAL_STEPS } from '../../features/burial/model'
import { LINE_PREFIX, terminalChrome } from '../../features/terminal/model'
import { completeSuggestion } from '../../features/terminal/suggestions'
import { useTerminalController } from '../../features/terminal/use-terminal'

function VoiceWaveform() {
  const [bars, setBars] = useState([2, 4, 3, 6, 4, 2, 5, 3])
  useEffect(() => {
    const id = setInterval(() => setBars(
      Array.from({ length: 8 }, () => Math.floor(Math.random() * 9) + 1),
    ), 120)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="flex items-center gap-[2px] mr-1" aria-label="Ghost speaking">
      {bars.map((height, index) => (
        <div key={index} className="w-[3px] bg-white" style={{
          height,
          opacity: 0.25 + height * 0.06,
          transition: 'height 0.1s',
        }} />
      ))}
    </div>
  )
}

function OraSpinner() {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setFrame((current) => (current + 1) % 4), 120)
    return () => clearInterval(id)
  }, [])
  return (
    <span className="text-[#888] text-xs ml-2 shrink-0 font-mono" role="status">
      {['◜', '◝', '◞', '◟'][frame]} thinking
    </span>
  )
}

/** Render-only terminal shell; ritual state and effects live in feature controllers. */
export function Terminal() {
  const terminal = useTerminalController()
  const chrome = terminalChrome(
    terminal.mode,
    terminal.selectedGrave,
    terminal.burialStep,
    BURIAL_STEPS.length,
  )

  return (
    <section
      className="ritual-terminal font-mono text-[15px] flex flex-col"
      data-mode={terminal.mode}
      aria-label="0xRIP terminal"
      style={{
        background: terminal.mode === 'cmd' ? 'transparent' : '#0a0a0a',
        border: terminal.mode === 'cmd' ? 'none' : '1px solid #2a2a2a',
      }}
    >
      {terminal.mode !== 'cmd' && (
        <div className="flex items-center justify-between px-5 py-2 border-b border-[#222] bg-[#0d0d0d] shrink-0">
          <span className="text-[#666] text-[11px] tracking-[2px] uppercase">{chrome.header}</span>
          <div className="flex items-center gap-2">
            {terminal.speaking && <VoiceWaveform />}
            <span className="text-[#444] text-[10px]">{chrome.hint}</span>
          </div>
        </div>
      )}

      <div
        ref={terminal.outputRef}
        onScroll={terminal.onScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="terminal-output flex-1 overflow-y-auto px-5 py-3 no-scrollbar"
        style={{ background: terminal.mode === 'cmd' ? 'transparent' : '#080808' }}
      >
        {terminal.lines.map((line, index) => (
          <div key={index} className="leading-[1.65] whitespace-pre-wrap break-words flex gap-2.5" style={{
            color: line.type === 'error' ? '#f44' : line.type === 'system' ? '#666'
              : line.type === 'input' ? '#aaa' : line.type === 'ghost' ? '#fff' : '#ccc',
            fontStyle: line.type === 'ghost' ? 'italic' : 'normal',
          }}>
            <span className="shrink-0 select-none" style={{
              color: line.type === 'error' ? '#f44' : line.type === 'ghost' ? '#555' : '#444',
              width: 14,
              textAlign: 'center',
            }}>{LINE_PREFIX[line.type]}</span>
            <span>{line.text}</span>
          </div>
        ))}
      </div>

      {terminal.scrolledUp && (
        <button
          type="button"
          className="px-5 py-1 text-[10px] text-[#555] text-center border-b border-[#1a1a1a] bg-[#0a0a0a]"
          onClick={() => {
            terminal.setScrolledUp(false)
            terminal.outputRef.current?.scrollTo(0, terminal.outputRef.current.scrollHeight)
          }}
        >
          ↓ new messages below
        </button>
      )}

      {terminal.suggestions.visible && terminal.suggestions.suggestions.length > 0 && (
        <div className="mx-4 border border-[#2a2a2a]" role="listbox" aria-label="Command suggestions" style={{
          background: terminal.mode === 'cmd' ? 'rgba(0,0,0,0.85)' : '#0d0d0d',
          borderBottom: 'none',
        }}>
          {terminal.suggestions.suggestions.map((suggestion, index) => (
            <button
              type="button"
              role="option"
              aria-selected={index === terminal.suggestions.selected}
              key={`${suggestion.cmd}-${suggestion.usage}`}
              className={`w-full px-4 py-2 flex gap-4 text-sm cursor-pointer border-b border-[#1a1a1a] last:border-0 ${
                index === terminal.suggestions.selected ? 'bg-[#1a1a1a] text-white' : 'text-[#888]'
              }`}
              onMouseEnter={() => terminal.suggestions.setSelected(index)}
              onClick={() => {
                terminal.onInput(completeSuggestion(suggestion))
                terminal.suggestions.dismiss()
                terminal.inputRef.current?.focus()
              }}
            >
              <span className="text-white font-bold w-28 shrink-0 text-left">{suggestion.cmd}</span>
              <span>{suggestion.desc}</span>
              {suggestion.usage !== suggestion.cmd && (
                <span className="text-[#555] ml-auto text-[11px]">{suggestion.usage}</span>
              )}
            </button>
          ))}
          <div className="px-4 py-1.5 text-[10px] text-[#555] flex gap-5 font-mono">
            <span>↑↓ navigate</span><span>↵ select</span><span>tab complete</span><span>esc close</span>
          </div>
        </div>
      )}

      <div className="flex items-center px-5 py-3.5" style={{
        borderTop: terminal.mode === 'cmd' ? '1px solid rgba(255,255,255,0.06)' : '1px solid #2a2a2a',
        background: terminal.mode === 'cmd' ? 'transparent' : '#0d0d0d',
      }}>
        <span className="text-[#666] mr-3 shrink-0 font-mono">{chrome.prompt}</span>
        <input
          ref={terminal.inputRef}
          value={terminal.input}
          onChange={(event) => terminal.onInput(event.target.value)}
          onKeyDown={terminal.onKeyDown}
          disabled={terminal.busy}
          aria-label={terminal.mode === 'chat'
            ? 'Message the summoned soul'
            : terminal.mode === 'bury' ? 'Burial ritual response' : 'Terminal command'}
          className="flex-1 bg-transparent text-white outline-none font-mono text-[15px] placeholder-[#333]"
          placeholder={terminal.mode === 'cmd' ? '/ for commands' : ''}
          autoFocus
        />
        {terminal.busy && <OraSpinner />}
      </div>

      <input
        ref={terminal.fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden="true"
        onChange={terminal.onPhotoSelected}
      />
    </section>
  )
}
