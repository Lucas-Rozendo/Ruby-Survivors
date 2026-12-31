import { useEffect, useRef } from 'react'
import { drawWeapon } from '../game/weaponArt'
import type { WeaponConversion, WeaponId } from '../game/weapons'

const formatBonus = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function formatWeaponConversion({ stat, bonus }: WeaponConversion, rank: number) {
  const value = bonus * rank
  if (stat === 'range') return '+' + formatBonus.format(value * 100) + '% de alcance base'
  if (stat === 'width') return '+' + formatBonus.format(value) + ' px de alcance lateral'
  return '+' + formatBonus.format(value) + ' px no raio base da explosão'
}

export function WeaponIcon({ id }: { id: WeaponId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.imageSmoothingEnabled = false
    context.clearRect(0, 0, 72, 60)
    context.save()
    context.translate(27, 36)
    context.rotate(-Math.PI / 5)
    drawWeapon(context, id, true)
    context.restore()
    // Fit the existing weapon silhouette to the same icon box, without changing its art.
    const pixels = context.getImageData(0, 0, 72, 60)
    let left=72,top=60,right=-1,bottom=-1
    for(let y=0;y<60;y++)for(let x=0;x<72;x++){
      if(pixels.data[(y*72+x)*4+3]<128)continue
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    }
    if(right<left||bottom<top)return
    const sprite=document.createElement('canvas')
    sprite.width=72;sprite.height=60
    sprite.getContext('2d')?.putImageData(pixels,0,0)
    const w=right-left+1,h=bottom-top+1,scale=Math.min(62/w,50/h)
    const dw=Math.round(w*scale),dh=Math.round(h*scale)
    context.clearRect(0,0,72,60)
    context.drawImage(sprite,left,top,w,h,Math.floor((72-dw)/2),Math.floor((60-dh)/2),dw,dh)
  }, [id])
  return <canvas ref={canvas} width={72} height={60} aria-hidden="true" />
}
