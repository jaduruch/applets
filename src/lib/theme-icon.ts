/** Matching cubic contours keep the hollow moon and sun on one continuous path.
 * Progress 0 is the broad crescent; progress 1 is the circular sun disc.
 */
const moon=[11,4, 6,7,3,12,4,17, 5,23,10,27,16,27, 20,27,24,25,26,22, 17,23,10,15,11,4];
const sun=[15,9, 11.6863,9,9,11.6863,9,15, 9,18.3137,11.6863,21,15,21, 18.3137,21,21,18.3137,21,15, 21,11.6863,18.3137,9,15,9];
export function themeDiscPath(progress:number):string {
 const t=Math.max(0,Math.min(1,progress));
 const points=moon.map((coordinate,index)=>coordinate+(sun[index]-coordinate)*t);
 return `M${points.slice(0,2).join(' ')}${Array.from({length:4},(_,index)=>`C${points.slice(2+index*6,8+index*6).join(' ')}`).join('')}Z`;
}
