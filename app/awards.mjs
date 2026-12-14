const praise=[
 'What a finish!', 'You made that look easy!', 'Take a bow!', 'That’s how you play it!',
 'A hand worth framing!', 'The table is impressed!', 'You’ve earned your flowers!'
]
const banter=[
 'Your chips just changed their mailing address.',
 'The cards have left you on read.',
 'A generous donation to the table.',
 'Your poker face deserves better cards.',
 'Your chips wanted to meet new people.',
 'The deck owes you an apology.',
 'That was a practice hand, right?',
 'Your comeback story starts now.'
]
export function settleAwards(g,paid,label,score){
 const winners=[...paid].map(([p,amount])=>({
   name:p.name,amount,hand:g.show?label([...p.cards,...g.board]):'All others folded'
 }))
 const big=[...paid].some(([p,n])=>n>=100*g.blind||(g.show&&score([...p.cards,...g.board])>=6*16**5))
 const losers=g.ps.filter(p=>!p.left&&p.total>0&&!paid.has(p))
 const target=losers.length?losers[(g.hand-1)%losers.length]:null
 const theme=big||g.hand%3===0?'jackpot':'flowers'
 g.award={winners,theme,at:Date.now(),praise:praise[(g.hand-1)%praise.length],
   roast:target?{name:target.name,line:banter[(g.hand-1)%banter.length]}:null}
 for(const p of g.ps)p.won=paid.has(p)
}
