// Display positions are independent of the original option IDs used for scoring.
export function isOptionOrder(order){
  return Array.isArray(order)&&order.length===5&&new Set(order).size===5&&order.every(id=>Number.isInteger(id)&&id>=0&&id<5);
}
export function makeOptionOrder(){
  const order=[0,1,2,3,4];
  for(let i=4;i>0;i--){const random=new Uint32Array(1);crypto.getRandomValues(random);const j=Math.floor(random[0]/4294967296*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  return order;
}
export function orderedOptions(question,order){
  if(!isOptionOrder(order))throw new Error('Invalid display option order');
  return order.map((answer,position)=>({answer,position,label:'ABCDE'[position],text:question.options[answer]}));
}
