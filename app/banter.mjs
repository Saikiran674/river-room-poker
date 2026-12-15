// Lines follow the player's name. Use only public outcomes, never mucked cards.
const table = [
  'did you just scan {winner}’s UPI code by mistake?',
  'even the auto driver would’ve negotiated before giving that much.',
  'you came for chai and ended up sponsoring the biscuits.',
  'your chips switched teams before the IPL auction even started.',
  'shall we put this on Splitwise under “dinner with {winner}”?',
  'your chips reached {winner} faster than a Blinkit order.',
  'you know the pot isn’t a wedding gift envelope, right?',
  'your comeback is arriving on platform 4. Currently running late.',
  'even the third umpire said, “Please don’t review this.”',
  'your chips saw a shorter queue at {winner}’s counter.',
  'that was a very expensive way to find out who your real friends are.',
  'you packed the lunchbox. {winner} ate the biryani.',
  'your poker face got 98 marks. What happened in practicals?',
  'the chai is still hot. Where did the chips go?',
  'did you set up a monthly SIP in {winner}’s stack?',
  'the family WhatsApp group has decided to keep this one quiet.',
  'your strategy looked better on the whiteboard at the chai stall.',
  'you gave {winner} the bigger half of the dosa. Very mature.',
  'your chips left without even saying “I’ll be back in five minutes.”',
  'somewhere a tuition teacher just sighed and erased the whole board.',
  'please collect your participation samosa at the exit.',
  'did {winner} say “just one bite” before taking the whole plate?',
  'even the pani puri guy gives you one extra at the end.',
  'your chips have moved to Bengaluru. Apparently the package was better.',
  'the table has voted. You’re bringing the snacks next time.',
  'that hand needs a better interval twist.',
  'you did all the group project work. {winner} got the marks.',
  'your luck is still on the IRCTC waiting list.',
  'your chips went out for a cutting chai and joined another table.',
  'the group chat is going to need a voice note explaining that one.',
  'you brought the fireworks. {winner} lit them.',
  'your game plan has been sent back for one more round of revisions.',
  'did you click “Pay now” instead of “Play now”?',
  'aunty wants to know how many chips the neighbour’s kid has left.',
  'the highlights editor just added a sad flute solo.',
  'you’ve been promoted to chief sponsor of {winner}’s next hand.'
]
const fold = [
  'you folded faster than a dosa at closing time.',
  'that exit was smoother than leaving a wedding after dinner.',
  'you saw the bill and suddenly remembered a very important call.',
  'you folded so neatly, the saree shop is hiring.',
  'you left the match before the strategic timeout.',
  'did your mum call you home just as the game got interesting?',
  'you took the emergency exit like the last metro was leaving.',
  'that hand went the way of every Goa plan in the group chat.',
  'even the chai biscuit held on a little longer.',
  'you folded before anyone could ask for your share of the petrol money.'
]
const showdown = [
  'you stayed till the end credits and {winner} got the hero entry.',
  'five cards on the board and still no OTP for the pot?',
  'you took it to the last ball. {winner} took the trophy.',
  'you waited for the river like it was the monsoon in May.',
  'all that suspense and the climax went to {winner}?',
  'you sat through the whole movie for a guest appearance.',
  'you could’ve saved the reveal for the next episode.',
  'you asked for a second opinion. The river agreed with {winner}.'
]
const preflop = [
  'the flop hadn’t even arrived. Were you double parked?',
  'two cards in and you already booked the return ticket?',
  'you left before the starters. Who does that at a buffet?',
  'the dealer was still warming up and you were already in the cab.',
  'that innings was shorter than the national anthem.',
  'you saw the opening scene and guessed the whole movie?'
]
const empty = [
  'your chip balance and my phone battery after a wedding are identical.',
  'the chai stall takes UPI. This table takes convincing a friend.',
  'time to find out which friend really meant “anything for you, bro.”',
  'your stack has gone on a complete Bharat bandh.',
  'all out! Time to give the post-match interview.',
  'even the Diwali sweet box lasted longer in the office pantry.'
]
const highCard = [
  'even the socks on the balcony found a pair.',
  'seven cards and still single? The aunties are getting involved.',
  'you brought a high card to a group assignment.',
  'did you ask for a singles ticket at the counter?'
]
const pair = [
  'one pair is enough for a wedding. Poker has higher standards.',
  'your pair came with a plus-one and still missed the guest list.',
  'that pair needed a little more family support.',
  'you showed up with a pair and {winner} brought the whole baraat.'
]
const bigPot = [
  'was that a poker hand or the down payment on a flat?',
  'did the IPL auction budget accidentally land in this pot?',
  'that pot was big enough to cook biryani for the whole building.',
  'please check the bill. I think they charged you for the entire baraat.'
]
const cheers = [
  'Chai’s on you tonight!', 'Straight to the highlights reel!', 'Somebody call the dhol team!',
  'Save that one for the family group.', 'Now that deserves an extra samosa.',
  'The chai stall has a new regular.', 'That’s a proper hero entry!',
  'Take a bow. The front row is whistling.', 'Make that a double cutting chai!',
  'The group chat has a new display picture.', 'A standing ovation from the last bench!',
  'Even the neighbours heard that celebration.', 'The good biscuits are coming out!',
  'Someone order the victory biryani.', 'Frame it next to the degree!',
  'That deserves a slow-motion replay.', 'The colony cup is coming home!',
  'One plate of bragging rights, served hot.', 'That’s how you earn the window seat.',
  'Save a little luck for the rest of us!'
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
