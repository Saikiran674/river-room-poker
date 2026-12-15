// Render only. Keep credentials and the OpenAI call out of the client build.
const instructions = `You are the witty friend at an Indian home poker night. Produce two short English lines with Indian or Telugu comic timing. Praise the winning play in under 65 characters. For the roast, the game prefixes the losing player's name and comma, so address them as "you" in under 105 characters. If no target return an empty roast.
Make the actual move the punchline. Pick a specific detail like a long pause to check (elapsed is in seconds), a huge raise then fold, a cheap showdown, a last-card surprise supported by the facts, a streak or repeat matchup. Combine it with ONE fresh everyday detail (Hyderabad traffic, cinema interval, hostel life, cricket, family plans, a chai stall). Use the style as intensity: Friendly is affectionate, Savage is cheeky, No Mercy is sharp but still playful. Never insult identity, appearance, class or real circumstances. No profanity, personal attacks, stereotypes, gambling advice or invented facts. Never guess hidden hands or claim a bluff. Only mention play chips.
Use {winner} for the primary winner when useful. Never invent names or print internal labels, IDs, brackets other than {winner}, hashtags, emojis or URLs. For multiple winners praise everyone. history is oldest first. Avoid previous jokes, punchlines and analogies. Return only the requested JSON.`
const format = {type:'json_schema',name:'hand_commentary',strict:true,schema:{
  type:'object',additionalProperties:false,required:['praise','roast'],
  properties:{praise:{type:'string'},roast:{type:'string'}}
}}

function context(g) {
  const winner=g.award.winners[0]
  const target=g.award.roast?.name
  const summary=p=>p&&({
    invested:p.total,folded:p.fold,remaining:p.stack,streak:p.streak,
    moves:g.movesThisHand.filter(x=>x.id===p.id).slice(-8).map(({id,...move})=>move)
  })
  const wp=g.ps.find(p=>p.won&&p.name===winner.name)
  const tp=g.ps.find(p=>!p.won&&!p.left&&p.name===target)
  return {
    style:g.banter,hand:g.hand,board:g.board,blind:g.blind,
    payouts:g.award.winners.map(w=>({chips:w.amount,hand:w.hand,bestFive:w.five})),
    primaryWinner:summary(wp),target:summary(tp)??null,
    history:g.recentHands.slice(0,-1).map(h=>({
      hand:h.hand,winnerWon:h.won.includes(wp.id),
      ...(tp?{targetWon:h.won.includes(tp.id),targetFolded:h.folded.includes(tp.id),
        targetLostToWinner:h.lost.includes(tp.id)&&h.won.includes(wp.id)}:{})
    })),
    previous:g.previousLines||[]
  }
}

function clean(line,limit) {
  if(typeof line!=='string'||!line.trim()||line.length>limit||
    /[<>@\n\r]|https?:|www\.|[{}]/i.test(line.replaceAll('{winner}','')))throw Error('Invalid line')
  return line.trim()
}

export function createCommentary(env, request=fetch) {
  const key=env.OPENAI_API_KEY?.trim()
  const limit=Number(env.OPENAI_DAILY_LIMIT??100)
  if(!key||!Number.isSafeInteger(limit)||limit<=0)return undefined
  let day=-1,used=0,minute=[]
  return async function comment(db,code,g) {
    const now=Date.now(),today=Math.floor(now/86400000)
    if(today!==day){day=today;used=0}
    minute=minute.filter(t=>now-t<60000)
    let lines
    try{
      if(used>=limit||minute.length>=6)return
      used++;minute.push(now)
      const response=await request('https://api.openai.com/v1/responses',{
        method:'POST',signal:AbortSignal.timeout(4500),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
        body:JSON.stringify({model:'gpt-4.1-mini',store:false,instructions,
          input:JSON.stringify(context(g)),text:{format},max_output_tokens:160})
      })
      if(!response.ok)throw Error('HTTP '+response.status)
      const result=await response.json()
      const parts=result.output?.find(x=>x.type==='message')?.content
      if(result.status!=='completed')throw Error('Incomplete')
      const parsed=JSON.parse(parts?.find(x=>x.type==='output_text')?.text)
      const praise=clean(parsed.praise,70)
      const roast=g.award.roast?clean(parsed.roast,112):''
      if(g.previousLines?.some(x=>x.praise===praise||(roast&&x.roast===roast)))throw Error('Duplicate')
      lines={praise,roast}
    }catch{
      console.warn('AI commentary unavailable. Using local banter.')
    }finally{
      // Only patch this exact result. Preserve concurrent actions and never overwrite a later hand.
      for(let i=0;i<5;i++){
        const row=db.prepare('SELECT data,rev FROM rooms WHERE code=?').bind(code).first()
        if(!row)break
        const current=JSON.parse(row.data),award=current.award
        if(current.hand!==g.hand||award?.at!==g.award.at||!award.pendingAI)break
        delete award.pendingAI
        if(lines){
          const fill=line=>line.replaceAll('{winner}',()=>award.winners[0].name)
          award.praise=fill(lines.praise)
          if(award.roast)award.roast.line=fill(lines.roast)
          award.ai=true
          current.previousLines=[...(current.previousLines||[]),lines].slice(-5)
        }
        const saved=db.prepare('UPDATE rooms SET data=?,rev=rev+1 WHERE code=? AND rev=?')
          .bind(JSON.stringify(current),code,row.rev).run()
        if(saved.meta.changes)break
      }
    }
  }
}
