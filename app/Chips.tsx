import {memo} from 'react'
import {stacks} from './stacks.mjs'

const colors=[
 [1,'#fff6de','#aba692','#215785'],
 [5,'#ff5646','#a70c18','#fff4d6'],
 [25,'#38ce8b','#006143','#fff4d6'],
 [100,'#515968','#0b101a','#f5ebd4'],
 [500,'#bf85ff','#522193','#fff4d6'],
 [1000,'#ffdc6e','#c17809','#702516'],[5000,'#7bdcf4','#10639d','#e5f5ff'],[10000,'#ff8cad','#bc215e','#fffde7']
] as const

// Share the inlays and rim profiles between every stack at the table.
export const ChipSymbols=memo(function ChipSymbols(){
 return <svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true"><defs>
 <linearGradient id="rimShade"><stop stopColor="#000" stopOpacity=".63"/><stop offset=".28" stopColor="#fff" stopOpacity=".13"/><stop offset=".62" stopColor="#000" stopOpacity=".14"/><stop offset="1" stopColor="#000" stopOpacity=".7"/></linearGradient>
 <radialGradient id="poolShadow"><stop stopOpacity=".85"/><stop offset="1" stopOpacity="0"/></radialGradient>
 {colors.map(([v,light,dark,insert])=><g key={v}>
 <linearGradient id={'paint'+v} x2=".35" y2="1"><stop stopColor={light}/><stop offset="1" stopColor={dark}/></linearGradient>
 <g id={'rim'+v}>
 <path d="M-50 0a50 27 0 0 0 100 0v10a50 27 0 0 1-100 0Z" fill={light}/>
 <path d="M-49 5Q-47 10-42 15v10Q-47 20-49 15ZM-25 23Q-18 25-10 26.5v10Q-18 35-25 33ZM10 26.5Q18 25 25 23v10Q18 35 10 36.5ZM42 15Q47 10 49 5v10Q47 20 42 25Z" fill={insert}/>
 <path d="M-50 0a50 27 0 0 0 100 0v10a50 27 0 0 1-100 0Z" fill="url(#rimShade)" stroke="#0007" strokeWidth="1"/>
 </g>
 <g id={'face'+v}>
 <circle r="49" stroke={dark} strokeWidth="2" fill={'url(#paint'+v+')'}/>
 {Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+(i*45+22.5)+')'} d="M-9 -48Q0 -50 9 -48L6 -34H-6Z" fill={insert}/>)}
 <circle r="34.5" fill={dark} stroke="#fff3c7" strokeWidth="1.6"/>
 <circle r="30.5" stroke="#ffefba" strokeWidth="2" strokeDasharray="3 3" fill="none"/>
 <circle r="26" fill="#fff4d9" stroke="#c3a264" strokeWidth="2"/>
 <text fontFamily="Arial,sans-serif" fontSize={v>=10000?16:v>=1000?19:v>=100?25:31} textAnchor="middle" fontWeight="900" fill={v===1?'#215785':dark} y={v>=100?8:11}>{v}</text>
 </g></g>)}
 </defs></svg>
})

export const Chips=memo(function Chips({amount,kind}:{amount:number,kind:'rack'|'pot'|'bet'}){
 const groups=stacks(amount)
 const step=kind==='bet'?66:84
 const width=116+step*(groups.length-1)
 const height=Math.max(1,...groups.map(s=>s.count))*10+66
 const description=groups.map(s=>s.count+' × '+s.value).join(', ')
 return <div className={'pile '+kind} title={description}>
 {amount>0&&<svg key={amount} viewBox={'0 0 '+width+' '+height} style={{aspectRatio:width+'/'+height}} role="img" aria-label={description}>
 {groups.map(({value,count},index)=><g key={value} transform={'translate('+(57+index*step)+' '+(height-42)+')'}>
 <ellipse rx="61" ry="29" cy="18" fill="url(#poolShadow)"/>
 {Array.from({length:count},(_,i)=><use key={i} href={'#rim'+value} y={-10*i}/>)}
 <use href={'#face'+value} transform={'translate(0 '+(-10*(count-1))+') scale(1 .54)'}/>
 </g>)}
 </svg>}
 <span>{kind==='pot'?'Pot ':kind==='bet'?'In ':''}{amount.toLocaleString('en-US')}{kind==='rack'?' chips':''}</span>
 </div>
})

export function ChipKey(){
 return <div className="chipkey" aria-label="Chip values">{colors.map(([v])=><span key={v}><svg viewBox="-52 -52 104 104" aria-hidden="true"><use href={'#face'+v}/></svg>{v.toLocaleString('en-US')}</span>)}</div>
}
