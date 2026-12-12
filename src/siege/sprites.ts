import atlasUrl from '../assets/siege28/sprites/atlas.png';
import rectangles from '../assets/siege28/sprites/atlas.json';
export {atlasUrl};export type SpriteName=keyof typeof rectangles;
export const spriteRects=rectangles;
export function paintSprite(c:CanvasRenderingContext2D,image:HTMLImageElement|undefined,name:SpriteName,x:number,bottom:number,width:number,height:number,flip=false,rotation=0){
 if(!image?.complete||!image.naturalWidth)return false;
 const [sx,sy,sw,sh]=rectangles[name],scale=Math.min(width/sw,height/sh),w=sw*scale,h=sh*scale;
 c.save();c.translate(x,bottom-h/2);if(flip)c.scale(-1,1);if(rotation)c.rotate(rotation);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,sx,sy,sw,sh,-w/2,-h/2,w,h);c.restore();return true;
}
