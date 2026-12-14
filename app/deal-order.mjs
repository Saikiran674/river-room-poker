// One full orbit per card, starting with the first participating seat after the button.
export function dealOrder(dealer,eligible){
 const order=[]
 for(let round=0;round<2;round++){
   for(let step=1;step<=eligible.length;step++){
     const seat=(dealer+step)%eligible.length
     if(eligible[seat])order.push({seat,round})
   }
 }
 return order
}
