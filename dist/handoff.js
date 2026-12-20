"use strict";
const storeKey="clayver."+document.body.dataset.project+".handoff.v1";
const form=document.querySelector(".log form"),status=form.querySelector("[role=status]");
const fields=["workspace","branch","stage","next"];
try{
 const saved=JSON.parse(localStorage.getItem(storeKey)||"null");
 if(saved && typeof saved==="object") for(const name of fields) if(typeof saved[name]==="string") form.elements[name].value=saved[name];
}catch{}
form.addEventListener("submit",e=>{
 e.preventDefault();
 const handoff=Object.fromEntries(fields.map(name=>[name,form.elements[name].value.trim()]));
 try{localStorage.setItem(storeKey,JSON.stringify(handoff));status.textContent="Handoff saved in this browser. GitHub was not changed.";}
 catch{status.textContent="This browser could not save the handoff. Copy it before closing this page.";}
});