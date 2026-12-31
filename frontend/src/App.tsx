import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { beginSession, finishSession } from './services/matchFlow'
import { readPendingResult, readAudioSettings, saveAudioSettings } from './services/storage'
import { readPlayerSave, updatePlayerSave, characterBuild, characterProgress, adventureReceiptProgress, equipTalentKit, updateTalents, setWeaponPlan } from './services/playerSave'
import type { Session } from './game/session'
import { HomePage } from './pages/HomePage'
import { EquipmentPage } from './pages/EquipmentPage'
import { RankingPage, ResultPage } from './pages/PreviewPages'
import type { MatchStatus } from './game/matchStatus'
import { createGameAudio } from './game/audio'
import type { ClassId } from './game/classes'
import type { MapId } from './game/maps'

const loadMatchPage = () => import('./pages/MatchPage')
const MatchPage = lazy(() => loadMatchPage().then(page => ({ default: page.MatchPage })))

export function App() {
  const [saved] = useState(readPendingResult)
  const [hasRecovery, setHasRecovery] = useState(Boolean(saved))
  const [offlineReady, setOfflineReady] = useState<boolean | null>(
    import.meta.env.PROD && 'serviceWorker' in navigator ? false : null,
  )
  const [screen, setScreen] = useState<'home' | 'match' | 'result' | 'ranking' | 'equipment'>(saved ? 'result' : 'home')
  const [player, setPlayer] = useState(saved?.player ?? '')
  const [classId, setClassId] = useState<ClassId>(saved?.session.game.classId ?? 'mage')
  const [mapId, setMapId] = useState<MapId>('classic')
  const [characterSave,setCharacterSave]=useState(()=>readPlayerSave().data)
  const activeKit=characterSave.talents[classId].kit
  const [result, setResult] = useState<MatchStatus | null>(saved?.status ?? null)
  const [session, setSession] = useState<Session | null>(saved?.session ?? null)
  const [score, setScore] = useState<number | null>(null)
  const [lootSaved, setLootSaved] = useState<boolean | null>(null)
  const [showAllEquipment, setShowAllEquipment] = useState(false)
  const [error, setError] = useState('')
  const [saveWarning, setSaveWarning] = useState('')
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [queueAhead, setQueueAhead] = useState<number | null>(null)
  const [{ volume, muted }, setAudioSettings] = useState(readAudioSettings)
  const [audio] = useState(() => createGameAudio({ volume, muted }))
  useEffect(() => () => audio.dispose(), [audio])

  useEffect(() => {
    const { state } = readPlayerSave()
    if (state === 'future') setSaveWarning('Salvamento de uma versão mais recente. Os dados foram preservados; o progresso desta sessão não será salvo.')
    else if (!updatePlayerSave(() => {})) setSaveWarning('Não foi possível salvar os dados neste navegador.')
    else if (state === 'invalid') setSaveWarning('Salvamento inválido. Uma cópia foi preservada e um novo salvamento foi iniciado.')
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const ready = () => setOfflineReady(Boolean(navigator.serviceWorker.controller))
    navigator.serviceWorker.addEventListener('controllerchange', ready)
    ready()
    navigator.serviceWorker.register('/offline-worker.js').catch(() => {
      // A blocked or failed cache must never prevent a normal online or local game.
      setOfflineReady(navigator.serviceWorker.controller ? true : null)
    })
    return () => navigator.serviceWorker.removeEventListener('controllerchange', ready)
  }, [])

  function changeAudio(value: number, silent: boolean) {
    const settings = { volume: value, muted: silent }
    setAudioSettings(settings)
    if (!saveAudioSettings(settings)) setSaveWarning('Não foi possível salvar os dados neste navegador.')
    audio.setVolume(value / 100, silent)
    if (!silent && value) audio.unlock(muted || volume === 0)
  }

  async function play(mode: Session['mode'], selectedMap = mapId) {
    if (busy.current) return
    audio.unlock(true)
    busy.current = true
    setPending(true)
    setError('')
    try {
      const [, next] = await Promise.all([loadMatchPage(), beginSession(mode, player, classId, mode === 'adventure' ? selectedMap : 'classic')])
      setSession(next)
      setScore(null)
      setLootSaved(null)
      setScreen('match')
    } catch (err) { setError(err instanceof Error ? err.message : 'API indisponível.') }
    finally { busy.current = false; setPending(false) }
  }
  const finish = useCallback(async (status: MatchStatus) => {
    if (!session || busy.current) return
    busy.current = true
    const online = session.mode === 'competitive'
    setPending(online)
    setError('')
    setResult(status)
    setScreen('result')
    let savedLocally = true
    if (!online) setLootSaved(null)
    try {
      setScore(await finishSession(session, status, player, setQueueAhead,
        () => {
          savedLocally = false
          setSaveWarning('Não foi possível registrar a partida no salvamento local.')
        }))
      if (!online) {
        setLootSaved(savedLocally)
        if (savedLocally) {setSaveWarning('');setCharacterSave(readPlayerSave().data)}
      }
    }
    catch (err) {
      if (!online) setLootSaved(false)
      setError(err instanceof Error ? err.message : 'Falha na validação.')
    }
    finally { busy.current = false; setPending(false); setQueueAhead(null); if (online) setHasRecovery(Boolean(readPendingResult())) }
  }, [session, player])
  const home = () => { setError(''); setCharacterSave(readPlayerSave().data); setScreen('home') }
  function recover() {
    const receipt = readPendingResult()
    if (!receipt) { setHasRecovery(false); return }
    setSession(receipt.session)
    setPlayer(receipt.player)
    setClassId(receipt.session.game.classId)
    setResult(receipt.status)
    setScore(null)
    setError('')
    setScreen('result')
  }
  const displayPlayer = session?.mode === 'adventure' ? player.trim() || 'Sobrevivente' : player

  return (
    <main className={screen === 'match' ? 'shell shell--playing' : 'shell'}>
      <header className="masthead">
        <span className="ruby" aria-hidden="true" />
        <span>Ruby <strong>Survivors</strong></span>
      </header>
      {error && <p role="alert">{error}</p>}
      {saveWarning && <p role="status">{saveWarning}</p>}
      {pending && <p role="status">{screen !== 'result' ? 'Preparando arena.'
        : !queueAhead ? 'Validando sua pontuação.'
        : queueAhead === 1 ? 'Uma partida à frente na fila.'
        : `${queueAhead} partidas à frente na fila.`}</p>}
      <fieldset disabled={pending} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      {screen === 'home' && <HomePage player={player} setPlayer={setPlayer}
        permanentXp={characterProgress(characterSave,classId).xp} weaponPlan={characterSave.weaponPlans[classId]} profileUnlocks={characterSave.unlocks}
        setWeaponPlan={plan=>{if(setWeaponPlan(classId,plan))setCharacterSave(readPlayerSave().data);else setSaveWarning('Não foi possível alterar a arma.')}}
        classId={classId} setClassId={setClassId} mapId={mapId} setMapId={setMapId}
        activeKit={activeKit} setActiveKit={kit => {if(equipTalentKit(classId,kit))setCharacterSave(readPlayerSave().data);else setSaveWarning('Não foi possível equipar a habilidade.')}}
        build={characterBuild(characterSave,classId)} setBuild={build=>{if(updateTalents(classId,build))setCharacterSave(readPlayerSave().data);else setSaveWarning('Não foi possível alterar os talentos.')}}
        play={play} offlineReady={offlineReady} recover={hasRecovery ? recover : undefined} ranking={() => setScreen('ranking')}
        equipment={() => { setShowAllEquipment(false); setScreen('equipment') }} />}
      {screen === 'equipment' && <EquipmentPage classId={classId} home={home} initialAll={showAllEquipment} />}
      {screen === 'match' && session && <Suspense fallback={<p role="status">Preparando arena.</p>}><MatchPage game={session.game} mode={session.mode} player={displayPlayer} finish={finish} home={home}
        audio={audio} audioControls={<div className="audio-controls">
          <input type="range" min={0} max={100} step={5} value={volume} aria-label="Volume dos efeitos"
            onChange={event => changeAudio(event.currentTarget.valueAsNumber, muted)} />
          <button type="button" aria-label="Silenciar áudio" aria-pressed={muted}
            onClick={() => changeAudio(volume, !muted)}>{muted ? 'Sem som' : 'Som'}</button>
        </div>} /></Suspense>}
      {screen === 'result' && result && session && <ResultPage player={displayPlayer} mode={session.mode} result={result} home={home}
        permanentProgress={session.mode==='adventure'&&lootSaved===true?adventureReceiptProgress(characterSave,session.localId):undefined}
        mapId={session.game.mapId} score={score} retry={() => play(session.mode, session.game.mapId ?? 'classic')} ranking={() => setScreen('ranking')}
        equipment={() => { setShowAllEquipment(true); setScreen('equipment') }} lootSaved={lootSaved} retrySave={() => finish(result)} />}
      {screen === 'result' && !pending && session?.mode === 'competitive' && result && score === null
        && <button className="primary" onClick={() => finish(result)}>Recuperar pontuação</button>}
      {screen === 'ranking' && <RankingPage home={home} />}
      </fieldset>
    </main>
  )
}

