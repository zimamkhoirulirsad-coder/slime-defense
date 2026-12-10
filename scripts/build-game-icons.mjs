// Original pixel emblem. All forms are drawn on a palette-indexed grid and scaled at export.
import fs from 'node:fs';
import { deflateSync } from 'node:zlib';
const out = new URL('../public/assets/icons/', import.meta.url);
const colors = ['00000000','101329','242443','453456','714858','a86345','dc9245','ffd466','fff2b0','074059','11667c','20939d','69e3da','77422c','bd671d','ef9c20','ffcc31','ffe665','fff3a1','302132','ffc169'];
function emblem(n) {
  const pixels = new Uint8Array(n*n);
  function poly(color, points) {
    const nodes = points.split(' ').map(p=>p.split(',').map(Number));
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      const px=x+.5, py=y+.5;
      let inside=false;
      for(let i=0,j=nodes.length-1;i<nodes.length;j=i++) {
        const [a,b]=nodes[i], [c,d]=nodes[j];
        if ((b>py)!==(d>py) && px<(c-a)*(py-b)/(d-b)+a) inside=!inside;
      }
      if(inside) pixels[y*n+x]=color;
    }
  }
  function rect(c,x,y,w,h){for(let j=y;j<y+h;j++)pixels.fill(c,j*n+x,j*n+x+w);}
  if(n===16){
    // Micro mark: keep the eyes two pixels tall; omit the engraved frame.
    const rows=['.......77.......','......777.......','.....77.........','..666777776666..','.69999999999996.','.69997777779996.','.69978877777996.','.69788777777796.','.69777777777796.','.69777177177796.','..697717717796..','..699777777996..','...6699999966...','.....669966.....','.......66.......','................'];
    const palette={'7':16,'8':18,'6':6,'9':9,'1':19};
    rows.forEach((r,y)=>[...r].forEach((v,x)=>pixels[y*n+x]=palette[v]||0));return pixels;
  }
  // Forged shield: bronze edge, illuminated upper lip, peacock enamel.
  poly(1,'4,13 14,13 22,9 32,5 42,9 50,13 60,13 60,35 57,43 51,50 42,56 32,62 22,56 13,50 7,43 4,35');
  poly(5,'6,15 15,15 23,11 32,8 41,11 49,15 58,15 58,35 55,42 49,49 40,55 32,59 24,55 15,49 9,42 6,35');
  poly(7,'6,15 15,15 23,11 32,8 41,11 49,15 58,15 55,18 48,18 40,15 32,12 24,15 16,18 9,18 9,34 6,35');
  poly(3,'10,19 17,19 24,16 32,13 40,16 47,19 54,19 54,35 51,42 44,49 32,56 20,49 13,42 10,35');
  poly(9,'12,21 18,21 32,15 46,21 52,21 52,35 49,41 42,47 32,53 22,47 15,41 12,35');
  poly(10,'12,21 18,21 32,15 44,20 33,23 21,32 15,40 12,34');
  poly(11,'13,22 19,22 31,17 25,21 17,25 13,30');
  // One forked bolt flows from the crown into the guardian silhouette.
  poly(1,'35,1 46,1 39,10 45,10 32,24 26,24 31,15 25,15');
  poly(15,'36,3 42,3 35,12 41,12 29,23 34,13 28,13');
  poly(18,'36,3 41,3 34,10 30,12');
  // Distinctive low domed body and paired squared eyes from the game sprite.
  poly(1,'18,28 22,28 22,24 27,24 27,22 38,22 38,24 43,24 43,27 47,27 47,31 50,31 50,38 48,38 48,42 43,42 43,44 22,44 22,42 17,42 17,39 14,39 14,33 18,33');
  poly(14,'17,34 20,34 20,29 24,29 24,26 29,26 29,24 37,24 37,26 42,26 42,29 45,29 45,32 48,32 48,37 46,37 46,40 42,40 42,42 23,42 23,40 18,40');
  poly(16,'17,34 20,34 20,29 24,29 24,26 29,26 29,24 37,24 37,26 42,26 42,29 45,29 45,35 43,35 43,38 39,38 39,40 23,40 23,38 17,38');
  poly(17,'20,31 24,31 24,27 30,27 30,25 36,25 36,27 31,27 31,29 26,29 26,32 22,32 22,34 20,34');
  rect(18,24,28,4,2);rect(18,21,31,3,2);
  rect(19,27,33,3,5);rect(19,37,33,3,5);rect(18,27,33,1,1);rect(18,37,33,1,1);
  rect(20,23,37,3,1);rect(20,41,37,3,1);
  // Inlaid diamond and rim glints; keep clear of the face.
  poly(1,'32,45 36,49 32,53 28,49');poly(11,'32,46 35,49 32,52 29,49');poly(12,'32,46 32,49 29,49');
  rect(8,7,15,6,1);rect(7,56,21,1,10);rect(6,11,41,2,2);rect(8,15,46,2,1);
  poly(12,'50,22 51,24 53,25 51,26 50,28 49,26 47,25 49,24');
  return pixels;
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(tag,data){const name=Buffer.from(tag), head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);let crc=0xffffffff;for(const b of Buffer.concat([name,data]))crc=crcTable[(crc^b)&255]^(crc>>>8);tail.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([head,name,data,tail]);}
function render(size,n,scale=1,solid=false){
  const art=emblem(n), side=Math.round(size*scale), pad=Math.floor((size-side)/2);
  const raw=Buffer.alloc(size*(4*size+1)),rgba=colors.map(c=>Buffer.from(c.length===6?c+'ff':c,'hex'));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const sx=Math.floor((x-pad)*n/side),sy=Math.floor((y-pad)*n/side);
    const index=sx>=0&&sx<n&&sy>=0&&sy<n?art[sy*n+sx]:0;
    rgba[index|| (solid?1:0)].copy(raw,y*(size*4+1)+1+x*4);
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(size);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const variants=[['favicon-16',16,16],['favicon-32',32,64],['icon-192',192,64],['icon-512',512,64],['apple-touch-icon',180,64,.84,true],['icon-maskable-512',512,64,.76,true]];
fs.mkdirSync(out,{recursive:true});
const images=variants.map(([name,...args])=>{const png=render(...args);fs.writeFileSync(new URL(name+'.png',out),png);return png;});
const ico=Buffer.alloc(38);ico.writeUInt16LE(1,2);ico.writeUInt16LE(2,4);let offset=38;
for(let i=0;i<2;i++){const p=6+i*16;ico[p]=ico[p+1]=16*(i+1);ico.writeUInt16LE(1,p+4);ico.writeUInt16LE(32,p+6);ico.writeUInt32LE(images[i].length,p+8);ico.writeUInt32LE(offset,p+12);offset+=images[i].length;}
fs.writeFileSync(new URL('../../favicon.ico',out),Buffer.concat([ico,...images.slice(0,2)]));
