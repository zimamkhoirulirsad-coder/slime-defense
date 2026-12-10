import fs from 'node:fs';
// A little waltz in D major. Each bar has six eighth-note positions.
const rate = 24000, eighth = 0.25, bar = 6 * eighth;
const chords = [[50,57,66],[47,54,62],[43,50,59],[45,52,61],[50,57,66],[54,61,69],[43,50,59],[45,52,61],
                [47,54,62],[42,49,57],[43,50,59],[50,57,66],[40,47,55],[45,52,61],[50,57,66],[45,52,61]];
const tune = [[74,0,78,81,0,78],[76,74,0,71,0,0],[71,74,78,79,0,78],[76,0,73,69,0,0],
              [74,78,81,85,0,83],[81,0,78,73,0,0],[79,78,74,71,0,74],[73,0,76,81,0,0],
              [83,0,81,78,74,0],[81,78,0,73,0,0],[79,0,83,86,0,83],[81,78,0,74,0,0],
              [76,79,83,81,79,0],[76,73,69,73,76,0],[78,0,74,69,0,0],[73,0,76,0,69,73]];
const samples = new Float32Array(rate * bar * chords.length);
const tau = 2*Math.PI;
function note(at, midi, length, gain, voice) {
  const hz = 440 * 2 ** ((midi-69)/12);
  for(let i=0;i<Math.floor(length*rate);i++){
    const t=i/rate, phase=tau*hz*t;
    const env=Math.min(1,t/.008)*Math.exp(-t*(voice==='bell'?7:4))*Math.min(1,(length-t)/.055);
    const wave=voice==='bell'? Math.sin(phase)+.28*Math.sin(phase*2)+.14*Math.sin(phase*3):
      voice==='bass'? Math.sin(phase)+.22*Math.sin(phase*2):Math.sin(phase)+.17*Math.sin(phase*3)+.07*Math.sin(phase*5);
    samples[(Math.round(at*rate)+i)%samples.length]+=gain*env*wave;
  }
}
chords.forEach(([root,fifth,third],b)=>{
  const start=b*bar;
  note(start,root,.46,.16,'bass');
  for(const beat of [2,4]){
    note(start+beat*eighth,fifth+12,.24,.048,'pluck');
    note(start+beat*eighth+.018,third+12,.22,.032,'bell');
  }
  tune[b].forEach((pitch,i)=>{
    if(!pitch)return;
    const time=start+i*eighth;
    note(time,pitch,.34,.12,'bell');
    note(time+.14,pitch,.27,.025,'bell');
  });
});
const wav=Buffer.alloc(44+samples.length*2);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);
wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);
samples.forEach((v,i)=>wav.writeInt16LE(Math.round(v*32767),44+i*2));
fs.writeFileSync(new URL('../public/audio/guardian-carousel.wav',import.meta.url),wav);
