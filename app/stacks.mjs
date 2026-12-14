// Leave lower denominations in the rack so a player has change for blinds.
export function stacks(total) {
 const groups=[]
 for(const [value,reserve] of [[10000,15000],[5000,6000],[1000,2000],[500,600],[100,200],[25,30],[5,5],[1,0]]){
   let count=Math.max(0,Math.floor((total-reserve)/value))
   total-=count*value
   if(count) groups.push({value,count})
 }
 return groups
}
