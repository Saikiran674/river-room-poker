import {handBanter} from './banter.mjs'
export function settleAwards(g,paid,label,score){
 const winners=[...paid].map(([p,amount])=>({
   name:p.name,amount,hand:g.show?label([...p.cards,...g.board]):'All others folded'
 }))
 const big=[...paid].some(([p,n])=>n>=100*g.blind||(g.show&&score([...p.cards,...g.board])>=6*16**5))
 const theme=big||g.hand%3===0?'jackpot':'flowers'
 g.award={winners,theme,at:Date.now(),...handBanter(g,paid,label)}
 for(const p of g.ps)p.won=paid.has(p)
}
