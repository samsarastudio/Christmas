const {chromium}=require('playwright'),fs=require('fs'),games=require('../public/catalog'),{execFileSync:exec}=require('child_process');
process.chdir(__dirname);
const captions=[
"Scan to join. Only the Police can choose who to accuse.",
"The actor sees a secret film and awards the correct guess.",
"Buzz in first. The TV host judges the song.",
"Compare clues across three passes, then vote for the odd word out.",
"Choose an answer before the timer runs out.",
"Vote for a friend and give them a chance to explain.",
"Pass a sketch to the next player and guess what comes back.",
"Match a number or colour. Call ONNU! before playing down to one card.",
"Use the same first letter for all four answers. The host reviews each entry.",
"Watch the phone mark each number. Five completed lines win.",
"Choose in secret at night. Vote together during the day.",
"Listen to the sound on the TV, then pick an answer on the phone."
];
const ff=(...args)=>exec("ffmpeg",["-hide_banner","-loglevel","error","-y",...args],{stdio:"inherit"});
const dur=f=>+exec("ffprobe",["-v","error","-show_entries","format=duration","-of","csv=p=0",f]);
const encode=['-an','-c:v','libx264','-threads','6','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-r','25'];
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1920,height:1080}});
 try{
 const asset=(file,type)=>'data:'+type+';base64,'+fs.readFileSync('../public/'+file).toString('base64');
 const css='<style>@font-face{font-family:F;src:url('+asset('fraunces-latin-600-normal.woff2','font/woff2')+')}@font-face{font-family:D;src:url('+asset('dm-sans-latin-500-normal.woff2','font/woff2')+')}body{margin:0;background:radial-gradient(ellipse at 25% 10%,#20594a,#082d27 95%);color:#fff7e5;height:1080px;font:28px D}em{font-style:normal;color:#ffc875}b{font:38px F}header,footer{display:flex;align-items:center;position:absolute;left:96px;right:96px;gap:30px;height:90px}header{top:0}footer{bottom:0}aside{margin-left:auto;color:#ffdb99;font-size:22px;letter-spacing:3px}small{color:#ffe2ad;font-size:22px;letter-spacing:3px}.rail{position:absolute;top:90px;left:96px;width:1280px;height:900px;box-shadow:0 0 0 4px #fff2d745;border-radius:5px}.r{left:1404px;width:420px}section{padding-left:125px;display:flex;align-items:center;height:100%;gap:110px}h1{font:108px/1.02 F;letter-spacing:-4px;margin:42px 0}p{font-size:33px;line-height:1.45}.grid{width:942px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px;transform:rotate(3deg)}.pic{width:221px;height:221px;border-radius:26px;background:url('+asset('game-art.png','image/png')+') 0 0/303% 404%}</style>';
 const shot=async(file,body)=>{await p.setContent(css+body);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:file+'.png'})};
 for(const end of [false,true]){
 const file=end?'end':'intro';
 await shot(file,'<section><div style="width:600px"><small>MERRYPOST　 ✦　 GAME ROOM</small><h1>'+(end?'12 games.<br><em>12 rounds.</em>':'Christmas<br><em>game night</em>')+'</h1><p>'+(end?'Every round reached its result<br>on the TV and player screens.':'12 Malayalam party games<br>TV and phone playthrough')+'</p><small>'+(end?'PLAYTEST COMPLETE':'SIMULATED PLAYERS')+'</small></div><div class="grid">'+games.map((_,i)=>'<div class="pic" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100/3+'%"></div>').join('')+'</div></section>');
 ff('-loop','1','-i',file+'.png','-t',end?'3':'3.6',...encode,file+'.mp4');
 }
 for(let g=0;g<12;g++){
 if(!fs.existsSync(g+'.json'))continue;
 const m=JSON.parse(fs.readFileSync(g+'.json'));
 if(m.failed||fs.existsSync('clip'+g+'.mp4')&&!process.argv.includes(String(g)))continue;
 const tv=g+'t.webm',phone=g+'p.webm',d=Math.min(m.duration-.12,dur(tv),dur(phone)),speed=g===7?Math.max(1,d/17):g===9?1.18:1;
 await shot('frame'+g,'<header><small>GAME　'+String(g+1).padStart(2,'0')+' / 12</small><b>'+m.title+'</b><aside style="position:absolute;right:450px">TV HOST</aside><aside>'+m.phone.toUpperCase()+'　/　PHONE</aside></header><div class="rail"></div><div class="rail r"></div><footer><em>✦</em>'+captions[g]+'<aside>'+(speed>1.01?'SPED UP　·　':'')+m.min+' PLAYERS</aside></footer>');
 const trim=f=>['-ss',(g===0?(f===tv?2.3:.5):Math.max(0,dur(f)-d-.05)).toFixed(3),'-i',f];
 ff(...trim(tv),...trim(phone),'-loop','1','-i','frame'+g+'.png','-filter_complex','[0:v]setpts=(PTS-STARTPTS)/'+speed+',fps=25[t];[1:v]setpts=(PTS-STARTPTS)/'+speed+',fps=25[p];[2:v][t]overlay=96:90:shortest=0[a];[a][p]overlay=1404:90:shortest=0[out]','-map','[out]','-t',(d/speed).toFixed(2),...encode,'clip'+g+'.mp4');
 console.log('rendered',g,dur('clip'+g+'.mp4'));
 }
 }finally{await b.close()}
})();
