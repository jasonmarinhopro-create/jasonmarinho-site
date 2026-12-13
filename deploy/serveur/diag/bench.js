const t=Date.now(); let x=0; for(let i=0;i<3e8;i++){x+=i%7} ; const a=Date.now()-t
const t2=Date.now(); const arr=Array.from({length:2e5},(_, i)=>({id:i, s:String(i)})); JSON.parse(JSON.stringify(arr)); arr.sort((p,q)=>q.s.localeCompare(p.s)); console.log('boucle', a, 'ms ; json+tri', Date.now()-t2, 'ms')
