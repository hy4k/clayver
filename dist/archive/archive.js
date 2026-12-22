'use strict';
const key='clayver.ideas.v1',list=document.getElementById('ideas'),query=document.getElementById('query'),status=document.getElementById('status');
function render(){let rows;try{rows=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(rows))throw new Error('Invalid format');}catch{status.textContent='The existing archive could not be read.';return;}
 list.replaceChildren();const q=query.value.trim().toLowerCase();const results=rows.filter(x=>x&&typeof x.text==='string'&&x.text.toLowerCase().includes(q));status.textContent=results.length?results.length+' saved idea'+(results.length===1?'':'s'):'No saved ideas found.';
 for(const item of results){const li=document.createElement('li');li.textContent=item.text;const when=new Date(item.createdAt);if(!isNaN(when)){const t=document.createElement('small');t.textContent=when.toLocaleString();li.append(t);}list.append(li);}
}
query.addEventListener('input',render);window.addEventListener('storage',e=>{if(e.key===key)render()});render();
