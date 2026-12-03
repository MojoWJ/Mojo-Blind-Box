export const SERIES=[
 {title:'1.0 系列',kind:'水果手机挂件',case:'display_case_1.0_blue_front_elevated',lid:'blind_box_1.0_blue_lid',front:'blind_box_1.0_blue_front',color:'#259dea',cols:3,items:[['红得发紫樱桃姐妹','cherries'],['卜要惹我卜卜仔','orange_carrot'],['四处流香香蕉哥','banana'],['紧张西西西瓜哥','watermelon'],['桃你喜欢蜜桃桃','peach'],['幸福刚好红苹果','red_apple']]},
 {title:'2.0 系列',kind:'生日蛋糕手机挂件',case:'display_case_2.0_green_front_elevated',lid:'blind_box_2.0_green_lid_concept',front:'blind_box_2.0_green_front',color:'#93af51',cols:4,items:[['经典奶油卜卜蛋糕','IMG_6653_transparent'],['浆果莓莓倔强卜蛋糕','IMG_6667_transparent'],['香浓黑巧香蕉蛋糕','IMG_6655_transparent'],['抹茶云朵柚子蛋糕','IMG_6659_transparent'],['浪漫樱花蜜桃蛋糕','IMG_6663_transparent'],['红丝绒草莓蛋糕','IMG_6661_transparent'],['开心果青苹果蛋糕','IMG_6657_transparent'],['香芋甜心樱桃蛋糕','IMG_6665_transparent']]}
];
// Rejection sampling avoids modulo bias. Every draw is independent, including repeats.
export function uniformIndex(n,random=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 if(!Number.isInteger(n)||n<1||n>0x100000000)throw new RangeError('Invalid count');
 const limit=Math.floor(0x100000000/n)*n;
 let value;do{value=random();}while(value>=limit);return value%n;
}
export function readCollection(storage){try{const x=JSON.parse(storage.getItem('mojo-collection-v1')||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch{return {};}}
export const asset=n=>`assets/${n}.webp`;
export function collectionStats(collected,seriesIndex){
 const counts=SERIES[seriesIndex].items.map((_,i)=>{const value=Number(collected[`${seriesIndex}-${i}`]);return Number.isFinite(value)&&value>0?Math.floor(value):0;});
 return {unique:counts.filter(n=>n>0).length,total:counts.length,opened:counts.reduce((sum,n)=>sum+n,0)};
}
