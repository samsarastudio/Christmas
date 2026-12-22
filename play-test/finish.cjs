const fs=require('fs'),{execFileSync:exec}=require('child_process'),games=require('../public/catalog');
process.chdir(__dirname);
const files=['intro',...games.map((_,i)=>'clip'+i),'end'];
let meta=';FFMETADATA1\ntitle=MerryPost • Christmas game night\n',ms=0,quiz=0;
const chapters=[];
fs.writeFileSync('list.txt',files.map(f=>"file '"+f+".mp4'").join('\n'));
for(const [i,f] of files.entries()){
 const start=ms;
 ms+=Math.round(1000*Number(exec("ffprobe",["-v","error","-show_entries","format=duration","-of","csv=p=0",f+'.mp4'])));
 const name=i===0?'Christmas game night':i===13?'Playtest complete':games[i-1][0];
 meta+='[CHAPTER]\nTIMEBASE=1/1000\nSTART='+start+'\nEND='+ms+'\ntitle='+name+'\n';
 if(i===12)quiz=start/1000;
 const time=new Date(start).toISOString().slice(14,19);
 console.log(time,name);
 if(i>0&&i<=12){
 const m=require('./'+(i-1)+'.json');
 if(!m.result||m.failed)throw Error(name);
 chapters.push('| '+time+' | '+name+' | '+m.min+' | '+m.result+' |');
 }
}
fs.writeFileSync('chapters.txt',meta);
fs.writeFileSync('../Game-room-results.md',['# MerryPost game room playtest','','All 12 rounds reached a result on the host and one selected player screen. Each test created a fresh room, decoded its displayed QR and joined the minimum number of players in separate Chromium browser sessions. The tests used an isolated local server. The QR codes shown in the recording have expired.','','| Video | Game | Players | Observed result |','|---|---|---:|---|',...chapters,'','The video shows automated browser play, including scripted drawing, voting and host decisions. Singing, acting and spoken discussion are simulated. The final quiz uses captured game audio. Bingo is sped up. Physical phones, remote networks, larger groups and every possible outcome were outside this run.'].join('\n'));
const rate=44100,pcm=new Float32Array(Math.ceil(ms*rate/1000));
const tau=2*Math.PI;
function pluck(sec,midi,amp,decay){
 const start=Math.round(sec*rate),w=440*2**((midi-69)/12)*tau;
 for(let i=0;i<rate*decay*5&&start+i<pcm.length;i++){
 const t=i/rate;pcm[start+i]+=amp*(Math.sin(t*w)+.23*Math.sin(2.003*t*w)+.08*Math.sin(3*t*w))*Math.exp(-t/decay)*Math.min(1,130*t)
 }
}
const chords=[[50,57,62,66,69,74],[47,54,59,62,66,71],[43,50,59,62,67,71],[45,52,57,61,64,69],[42,49,57,62,66,69],[43,50,55,59,62,67],[40,47,55,59,62,64],[45,52,57,62,64,69]];
const beat=60/102;
for(let bar=0;bar*beat*4<quiz-1;bar++){
 const t=bar*beat*4,c=chords[bar%8];
 pluck(t,c[0],.088,.35);pluck(t+beat*2,c[1],.064,.3);
 const pattern=bar%4===3?[4,3,2,4,3,2]:bar%2?[3,4,2,3,5,4]:[2,3,4,3,2,4];
 [0,.5,1.5,2,2.5,3.5].forEach((d,k)=>pluck(t+d*beat,c[pattern[k]],.047,.19));
 if(bar%4===0||bar%4===2)[0,1.5,2.5].forEach((d,k)=>pluck(t+d*beat,c[[4,3,5][k]]+12,.024,.32));
}
for(let i=0;i<pcm.length;i++)pcm[i]*=Math.min(1,Math.max(0,(quiz-i/rate)/1.25));
[50,57,62,66,69,74].forEach((m,i)=>pluck(ms/1000-3+i*.155,m,.071,.46));
fs.writeFileSync('bed.raw',Buffer.from(pcm.buffer));
const delay=Math.round(1000*(quiz+require('./11.json').audio-.12));
exec('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i','list.txt','-f','f32le','-ar','44100','-ac','1','-i','bed.raw','-i','quiz.webm','-f','ffmetadata','-i','chapters.txt','-filter_complex','[2:a]adelay='+delay+':all=1[s];[1:a][s]amix=inputs=2:duration=first:normalize=0,volume=1.25[a]','-map','0:v','-map','[a]','-map_metadata','3','-map_chapters','3','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','../MerryPost-12-Games.mp4'],{stdio:'inherit'});
fs.unlinkSync('bed.raw');
