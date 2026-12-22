const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),{PNG}=require('pngjs'),qr=require('jsqr');
process.env.HOST_PASSWORD=require('crypto').randomUUID();
const {server}=require('../server'),games=require('../public/catalog');
const wait=t=>new Promise(r=>setTimeout(r,t)),dir=__dirname+'/';
const words=fs.readFileSync('bots.js','utf8').split('const words = [')[1].split('];')[0].match(/"[a-zA-Z ]+"/g).map(w=>JSON.parse(w).split(' '));
const names=['Anu','Binu','Meera','Arjun','Nila'];
let browser,url;
const op=x=>'[data-op="'+x+'"]',click=(p,x)=>p.locator(op(x)).first().click(),ready=(p,x)=>p.waitForSelector(x),text=(p,x)=>p.locator(x).first().innerText();
async function run(g){
 const pages=[],errors=[],[title,min]=games[g];
 let t0,selected=0,at,info={g,title,min};
 async function page(width){
  const viewport={width,height:900};
  const p=await browser.newPage({viewport,isMobile:width<500,hasTouch:width<500,recordVideo:{dir,size:viewport}});
  pages.push(p);p.setDefaultTimeout(8500);p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());
  await p.addInitScript(()=>{
   document.addEventListener("pointerdown",e=>{
    const dot=document.createElement("div");
    dot.style.cssText="position:fixed;z-index:2147483647;pointer-events:none;width:46px;height:46px;border:4px solid #ef8b11;background:#ffb12155;border-radius:50%;left:"+(e.clientX-23)+"px;top:"+(e.clientY-23)+"px";
    document.body.append(dot);dot.animate([{opacity:1,transform:"scale(.5)"},{opacity:0,transform:"scale(1.45)"}],{duration:560});setTimeout(()=>dot.remove(),550)
   },true);
  });return p;
 }
 const tv=await page(1280);
 try{
  await tv.goto(url+'/games.html');await tv.locator('#cards button').nth(g).click();await tv.click('#host');
  await tv.fill('#hostLogin input',process.env.HOST_PASSWORD);await tv.click('#hostLogin .primary');
  const png=PNG.sync.read(await tv.locator('#room img').screenshot()),link=qr(png.data,png.width,png.height).data;
  assert(link.startsWith(url+'/room.html?join='));
  if(g===11){await click(tv,'offline');await ready(tv,'text=6 offline instrumental clips');}
  const phones=[];
  for(let i=0;i<min;i++){
   const p=await page(420);phones.push(p);await p.goto(link);await ready(p,'#join');
   if(i===0&&g===0){t0=Date.now();await wait(800);await p.locator('[name=nickname]').pressSequentially(names[i],{delay:145});await wait(450)}
   else await p.fill('[name=nickname]',names[i]);
   await p.click('#join button');await ready(p,'.personRow');
  }
  await ready(tv,op('start')+':enabled');
  if(!t0)t0=Date.now();
  await wait(g===0?1900:950);await click(tv,'start');await wait(3000);await click(tv,'begin');await ready(tv,op('lobby'));
  const [a,b,c]=phones;
  const secrets=()=>Promise.all(phones.map(p=>text(p,'.secret')));
  const pick=(p,i,action='answer')=>p.click(op(action)+'[data-v="'+i+'"]');
  const vote=async target=>{for(const [i,p] of phones.entries()){await pick(p,i===target?(i+1)%min:target);await wait(260)}};
  switch(g){
   case 0:{
    const roles=await secrets();const officer=roles.indexOf('Police');assert(officer>=0);
    await wait(3100);await pick(phones[officer],roles.indexOf('Kallan'),'pick');break;
   }
   case 1:await ready(a,'.secret');await wait(3500);await pick(a,1,'pick');break;
   case 2:await ready(a,op('buzz'));await wait(1450);await click(a,'buzz');await ready(tv,op('yes'));await wait(2350);await click(tv,'yes');break;
   case 3:{
    const roles=await secrets();assert.equal(new Set(roles).size,2);
    for(let j=0;j<3;j++){await wait(1550);await click(tv,'next')}
    await ready(a,op('answer'));await wait(1450);await vote(roles.findIndex(x=>roles.filter(y=>x===y).length===1));break;
   }
   case 4:case 11:{
    if(g===11){await wait(1250);at=Date.now();info.tune=await tv.evaluate(()=>state.sound.tune);await click(tv,'listen')}
    await ready(a,op('answer'));await wait(g===11?4200:2700);const opts=await a.locator('.options button').allTextContents();
    const correct=opts.findIndex(v=>['Alappuzha','Pathimugam','Premam','Idukki','Chingam','Plantain','Jeethu Joseph','Great hornbill','11','Periyar','Chenda','Thrissur'].includes(v));
    await pick(a,correct<0?0:correct);await wait(650);await pick(b,correct===2?0:2);
    if(g===11){
     require('child_process').execFileSync('ffmpeg',['-y','-loglevel','error','-i','public/tunes/'+info.tune+'.mp3','-t','4.85',dir+'quiz.webm']);info.audio=(at-t0)/1000;
    }break;
   }
   case 5:await ready(a,op('answer'));await wait(2350);await vote(1);await ready(tv,'#timer');await wait(2100);await click(tv,'next');break;
   case 6:{
    const templates=[[[70,230,530,230,450,320,150,320,70,230],[290,230,290,60,450,200,290,200],[190,225,190,150,250,150,250,225],[80,348,150,336,220,350,300,336,385,350,460,336]],
    [[300,35,170,180,245,180,125,305,475,305,355,180,430,180,300,35],[275,305,275,365,325,365,325,305]],
    [[120,160,480,160,480,340,120,340,120,160],[300,340,300,160,220,70,180,110,300,160,420,110,380,70,300,160],[120,230,480,230]]];
    const tasks=await secrets();console.log(tasks);
    const oval=(x,y,w,h)=>Array.from({length:21},(_,i)=>[x+w*Math.cos(i*Math.PI/10),y+h*Math.sin(i*Math.PI/10)]).flat();
    const vehicle=[oval(160,300,48,48),oval(445,300,48,48),[70,270,70,125,395,125,510,215,510,270,70,270],[180,125,180,215,470,215],[300,125,300,215]];
    const face=[oval(300,220,125,115),oval(260,195,7,7),oval(340,195,7,7),[260,265,300,285,340,265]];
    const get=t=>{
     if(t.includes("boat"))return ["A boat",templates[0]];
     if(t.includes("tree"))return ["A tree",templates[1].concat([[235,214,365,214,350,251,314,251,300,225,287,251,250,251,235,214]])];
     if(t.includes("fish"))return ["A fish",[[450,230,510,170,510,305,450,230],oval(300,230,150,83),oval(200,213,10,10),[80,116,141,58,245,34,355,34,459,58,520,116,80,116],[300,116,300,210]]];
     if(t.includes("bus")||t.includes("auto")||t.includes("jeep"))return ["A bus",vehicle];
     if(t.includes("cake"))return ["Birthday cake",[[135,125,465,125,465,300,135,300,135,125],[135,215,465,215],[300,125,300,65,310,35,320,65,300,65]]];
     if(t.includes("snowman"))return ["Snowman",[oval(300,121,70,70),oval(300,285,100,94),[276,113,280,112],[325,113,329,112],[300,133,343,142,300,148]]];
     if(t.includes("cat")||t.includes("tiger"))return ["A cat",face.concat([[183,180,161,48,251,114],[349,114,439,48,417,180],[80,216,222,240,80,268],[520,216,378,240,520,268]])];
     if(t.includes("elephant"))return ["Elephant",face.concat([oval(140,174,61,96),oval(460,174,61,96),[275,245,275,370,396,370,396,342,325,342,325,245]])];
     if(t.includes("banana"))return ["Banana",[[90,150,172,225,265,240,377,221,477,143,505,60,526,75,500,209,421,297,290,332,178,296,90,150]]];
     if(t.includes("cow")||t.includes("reindeer"))return ["Animal with horns",face.concat([[209,135,128,95,129,28,168,78,233,117],[391,135,472,95,471,28,432,78,367,117]])];
     if(t.includes("rooster")||t.includes("penguin"))return ["A bird",face.concat([[300,224,335,244,300,255,300,224],[202,144,175,77,263,111,277,55,310,111]])];
     if(t.includes("monkey"))return ["Monkey",face.concat([oval(151,192,37,37),oval(449,192,37,37)])];
     if(t.includes("coconut"))return ["Dancing face",face.concat([[180,212,110,145,90,78],[420,212,470,289,523,244],[274,335,241,375,210,345],[341,335,404,374,444,339]])];
     return ["Smiling face",face];
    };
    const sketches=tasks.map(get);
    await Promise.all(phones.map(async(p,i)=>{
     await ready(p,'#pad');const rect=await p.locator('#pad').boundingBox();await wait(1000);
     for(const line of sketches[i][1]){
      for(let k=0;k<line.length;k+=2){
       await p.mouse.move(rect.x+rect.width*line[k]/600,rect.y+rect.height*line[k+1]/400,{steps:k?Math.max(1,Math.floor(54/line.length)):1});if(!k)await p.mouse.down();
      }await p.mouse.up()
     }await wait(750);await click(p,'sketch');await ready(p,'#guess');await wait(950);
     await p.locator('#guess input').pressSequentially(sketches[(i+2)%3][0],{delay:112});await wait(550);await p.click('#guess button')
    }));break;
   }
   case 7:{
    for(let j=0;j<350;j++){
     await tv.waitForFunction(()=>document.querySelector('[data-op=start]')||document.querySelector('.panel h2')?.innerText.endsWith('to play'));
     if(await tv.locator(op('start')).count())break;
     const i=j%2,p=phones[i];
     await ready(p,op('draw'));await wait(j===0?1600:240);
     if(await p.locator(op('play')).count()){
      if(await p.locator('#onnu').count())await p.check('#onnu');
      await click(p,'play');
     }else await click(p,'draw');
     await tv.waitForFunction(n=>document.querySelector('[data-op=start]')||document.querySelector('.panel h2')?.innerText.startsWith(n),names[1-i]);
    }break;
   }
   case 8:{
    const letter=await text(tv,'.hero');const row=words.find(w=>w[0][0]===letter);assert(row);
    await Promise.all(phones.map(async p=>{
     await ready(p,'#words');await wait(650);
     for(let i=0;i<4;i++)await p.locator('#words input').nth(i).pressSequentially(row[i],{delay:100});
     await wait(800);await p.click('#words button');
    }));await ready(tv,op('score'));await wait(2000);await click(tv,'score');break;
   }
   case 9:await ready(a,'.board');await wait(1200);for(let n=0;n<25;n++){await click(tv,'call');await wait(330);if(await tv.locator(op('start')).count())break}break;
   case 10:{
    const roles=await secrets();selected=roles.indexOf('Mafia');let villager=roles.indexOf('Villager');
    await wait(2250);await pick(phones[selected],villager);await wait(800);await pick(phones[roles.indexOf('Healer')],villager);
    await tv.waitForSelector('h2:text("Day 1")');await wait(2100);await vote(selected);break;
   }
  }
  await ready(tv,op('start'));await ready(phones[selected],'.personRow');
  info.result=await text(tv,'.panel h2');assert(!errors.length,errors.join(' '));await wait(2850);
  info.duration=(Date.now()-t0)/1000;info.phone=names[selected];
  console.log('PASS',g,info.result,info.duration);
 }catch(e){console.log('FAIL',g,e.message,errors);await tv.screenshot({path:dir+'error'+g+'.png'});info.failed=true}
 finally{
  await Promise.all(pages.map(async(p,i)=>{const v=p.video();await p.close();const path=await v.path();if(!i||i===selected+1)fs.renameSync(path,dir+g+(i?'p':'t')+'.webm');else fs.unlinkSync(path)}));
  fs.writeFileSync(dir+g+'.json',JSON.stringify(info));
 }
}
(async()=>{server.listen(0,'127.0.0.1');await require('events').once(server,'listening');url=process.env.SHARE_ORIGIN='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch();
const queue=process.argv.length>2?process.argv.slice(2).map(Number):games.map((_,i)=>i);
async function worker(){while(queue.length)await run(queue.shift())}
try{await Promise.all([worker(),worker()])}finally{await browser.close();server.close()}
})();
