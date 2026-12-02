import { useRef } from 'react'
import { ArenaArt } from '../components/ArenaArt'
import { survivalConfig } from '../game/survival'

type Props = {
  player: string
  setPlayer: (name: string) => void
  play: () => void
  ranking: () => void
}

export function HomePage({ player, setPlayer, play, ranking }: Props) {
  const guide = useRef<HTMLDialogElement>(null)

  return (
    <>
      <section className="hero" aria-labelledby="title">
        <ArenaArt />
        <div className="hero-copy">
          <p className="eyebrow">A cripta rubra</p>
          <h1 id="title">Ruby <em>Survivors</em></h1>
          <p>Sobreviva à horda carmesim.</p>
        </div>
      </section>
      <form className="menu" onSubmit={(event) => {
        event.preventDefault()
        if (player.trim()) play()
      }}>
        <label className="field">
          Nome do sobrevivente
          <input required maxLength={24} pattern={'.*\\S.*'} value={player}
            onChange={(event) => setPlayer(event.target.value)} placeholder="Digite seu nome" />
        </label>
        <button className="primary" type="submit">Jogar</button>
        <div className="actions">
          <button type="button" onClick={ranking}>Ranking</button>
          <button type="button" onClick={() => guide.current?.showModal()}>Como jogar</button>
        </div>
      </form>
      <dialog ref={guide} aria-labelledby="guide-title">
        <h2 id="guide-title">Como jogar</h2>
        <p>Use WASD ou as setas no teclado, ou arraste o joystick na tela.</p>
        <p>No computador, mire com o mouse e segure o botão esquerdo para disparar. No celular, use o joystick direito para mirar e disparar, ou toque em Atacar para usar a última mira.</p>
        <p>Aproxime-se dos cristais para ganhar XP e escolher melhorias.</p>
        <p>Evite o contato com os inimigos e sobreviva por até {survivalConfig.duration / 60} minutos.</p>
        <form method="dialog"><button className="primary">Voltar</button></form>
      </dialog>
    </>
  )
}
