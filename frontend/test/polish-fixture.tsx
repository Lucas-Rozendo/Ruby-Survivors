// Mounted only by the visual test, never by the production entry point.
import { createRoot } from 'react-dom/client'
import { GameArena } from '../src/components/GameArena'
import { ResultPage } from '../src/pages/PreviewPages'
import { createGameAudio } from '../src/game/audio'
import { defaultActives } from '../src/game/activeSkills'
import { createMatch } from '../src/game/match'
import { matchStatus } from '../src/game/matchStatus'
import '../src/styles.css'
import '../src/interface.css'

const kit=defaultActives('mage')
const match=createMatch(12,'mage',undefined,true,true,'classic',false,false,false,true,kit)
const status=matchStatus(match.combat,match.survival)
const root=createRoot(document.getElementById('root')!)
const noop=()=>{}
const audio=createGameAudio({volume:0,muted:true})
root.render(<main className="shell shell--playing"><section className="screen match-screen">
  <GameArena {...status} game={{seed:12,classId:'mage',activeLoadout:kit,replay:{ticks:0,commands:[],choices:[]}}}
    player="Sobrevivente" onStatus={noop} offers={[{id:'power',rank:0},{id:'vitality',rank:0},{id:'runicShard',rank:0}]}
    level={2} choiceSeconds={12} audio={audio} manualPause specialReady={false} adventureLoot />
</section></main>)
window.addEventListener('polish-result',()=>root.render(<main className="shell">
  <ResultPage player="Sobrevivente" mode="adventure" result={{...status,health:0,seconds:253,kills:432,level:4,bossesDefeated:1}}
    score={null} home={noop} retry={noop} ranking={noop} lootSaved />
</main>))
