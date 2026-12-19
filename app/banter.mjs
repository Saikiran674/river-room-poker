// Lines follow the player's name. Use only public outcomes, never mucked cards.
const table = [
  "em ra, ila aaduthunnavu?",
  "nee chips anni pakkintiki vellipoyayi ga!",
  "chai kosam vachhi chips ichhesava?",
  "nee chips ki {winner} ante antha ishtama?",
  "pot ni gift anukunnava enti?",
  "nee chips ki veedkolu cheppava?",
  "ee hand gurinchi group lo maatladukundam!",
  "chips vellipoyayi, chai ayina taagu!",
  "nee plan enti? Maaku kooda cheppu!",
  "ee round ki nuvve snacks sponsor aa?",
  "nee chips akkadiki ela vellayo choosava?",
  "comeback eppudu? Andaram eduru choostunnam!",
  "nee chips ki ee table nachhaleda enti?",
  "next hand lo ayina katha maarusthava?",
  "ee hand ni marchipovadaniki inko chai kavali!",
  "nee chips ni {winner} baaga choosukuntaru le!",
  "poraatam needi, pot maatram pakkavaalladi!",
  "chips poyina style taggakudadhu anthe!",
  "nee chips ki kottha address dorikindi!",
  "ee hand ki background lo sad music veyyala?",
  "next round kosam oka manchi plan vesuko!",
  "nee chips anni atithulla vellipoyayi!",
  "pot choosi oorukovalsi vachhindi ga!",
  "chips ki selavu ichhesava enti?",
  "ee hand replay choosthava, vaddule antara?",
  "nee chips ni malli piluvu, vastayemo!",
  "chai challaarakamunde chips vellipoyayi!",
  "ee round ki navvukuni, next round choosukundam!",
  "chips ichhi maree aadisthunnava?",
  "nee stack choosi naaku jaalesthondi!",
  "pot lo nee vaata gurtundiga?",
  "ee hand ni highlights lo pettala?",
  "nee chips kooda {winner} fan aa?",
  "ivvala chips tho daagudumoothalu aaduthunnava?",
  "nee plan ki chinna repair kaavali anukunta!",
  "ee round story intlo cheppaku le!"
]
const fold = [
  "fold chesi mellaga jaarukunnava?",
  "antha aalochinchi chivariki fold aa?",
  "cards pakkana petti chai pattukunnava?",
  "fold chesav, ika audience lo koorcho!",
  "ee hand ki nuvvu interval lo vellipoyava?",
  "fold button tho baaga friendship chesav!",
  "aadadam aapesi cinema choosthunnava?",
  "cards ki selavu ichhesav ga!",
  "ee round nunchi silent ga bayataki vachhesav!",
  "fold chesi pot ni dooram nunchi choosthunnava?"
]
const showdown = [
  "chivari varaku choosav, pot maatram raaledu!",
  "climax varaku unnav, hero maatram vere vaallu!",
  "anni cards choosina katha maaraledu ga!",
  "river vachhina nee vaipu raaledu!",
  "chivari scene lo pot chejaaripoyindi ga!",
  "showdown varaku vachhi khaali chethulena?",
  "antha suspense, chivariki idi aa!",
  "board motham choosav, pot maatram choodatame!"
]
const preflop = [
  "flop raakunde vellipoyava?",
  "rendu cards ke intha tondara enti?",
  "aataki mundhe interval teesukunnava?",
  "modati scene ke cinema ayipoyinda?",
  "flop ayina choodakunda vellipoyav ga!",
  "board khaali ga undi, nuvvu appude fold aa?"
]
const empty = [
  "chips anni ayipoyayi, ippudu plan enti?",
  "stack khaali, chai cup ayina ninduga unda?",
  "chivari chip kooda vellipoyinda!",
  "nee stack ki full stop pettesav ga!",
  "chips levu, maatlu maatram taggavu ga!",
  "ippudu chips iche friend evaro choodali!"
]
const highCard = [
  "okka pair kooda dorakaledaa?",
  "high card tho entha dooram veltham anukunnav?",
  "cards anni vachhayi, pair maatram raaledu!",
  "nee cards ki okadaanitho okati padatleda?"
]
const pair = [
  "okka pair saripothundi anukunnava?",
  "pair vachhindani pandaga chesukunnava?",
  "nee pair ki inkonchem thodu kaavali!",
  "pair undi, pot maatram ledu ga!"
]
const bigPot = [
  "pot lo inni chips enduku posav?",
  "chips ni ginjallaga challesav enti?",
  "intha pedda pot ki nuvve sponsor aa?",
  "pot nimpav, intiki teesukellalekapoyav ga!"
]
const cheers = [
  "Bhale aadaru!",
  "Adiripoyindi ee hand!",
  "Ee round meede!",
  "Chips anni mee vaipuke!",
  "Chai tho paatu celebration kooda!",
  "Ila undaali aata ante!",
  "Ee gelupuki oka whistle veyyali!",
  "Pot pattukunnaru ga!",
  "Ee hand gurthundipothundi!",
  "Super ga aadaru!",
  "Gelupu mee vente!",
  "Ee round lo adaragottaru!",
  "Chai party ivvaalsinde!",
  "Bhale gelicharu!",
  "Chips tho pandaga chesukondi!",
  "Ee hand ki claps kottalsinde!",
  "Chivari navvu meede!",
  "Ee pot meeke sontham!",
  "Ika celebration modalu pettandi!",
  "Ee gelupu maamuluga ledu!"
]
const pick = items => items[Math.floor(Math.random()*items.length)]
function draw(history, base, specials, limit) {
  const fresh = line => !history.includes(line)
  const options = specials.map(pool=>pool.filter(fresh)).filter(pool=>pool.length)
  const line = pick(options.length && Math.random()<0.8 ? pick(options) : base.filter(fresh))
  history.push(line)
  if(history.length>limit) history.shift()
  return line
}

export function handBanter(g,paid,label){
  const memory = g.banterMemory ??= {lines:[],cheers:[],last:null}
  const praise = draw(memory.cheers,cheers,[],16)
  const eligible = g.ps.filter(p=>!p.left&&p.total>0&&!paid.has(p))
  if(!eligible.length)return {praise,roast:null}
  const others = eligible.filter(p=>p.name!==memory.last)
  const p = pick(others.length?others:eligible)
  memory.last=p.name
  const topics=[]
  if(p.fold){
    topics.push(fold)
    if(!g.board.length)topics.push(preflop)
  }else if(g.show){
    topics.push(showdown)
    const hand=label([...p.cards,...g.board])
    if(hand==='High Card')topics.push(highCard)
    if(hand==='One Pair')topics.push(pair)
  }
  if(p.stack===0)topics.push(empty)
  if(p.total>=40*g.blind)topics.push(bigPot)
  const line=draw(memory.lines,table,topics,32)
  const winner=pick([...paid.keys()])
  return {praise,roast:{name:p.name,line:line.replace('{winner}',()=>winner.name)}}
}
