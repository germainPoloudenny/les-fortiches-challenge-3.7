"use strict";
const $ = id => document.getElementById(id);
const {profile,diagnostics,frames,gold} = JSON.parse($("data").textContent);
const fields = [
  ["CsUnc","Spherical aberration","mm"],["convTEM","Convergence angle","mrad"],
  ["Cc","Chromatic aberration *","mm"],["dE","Energy spread *","eV"],
  ["magCal","Field of view / nominal","×"],["camLCal","Camera length / nominal","×"],
  ["ellip","Ellipticity",""],["ellipAng","Ellipticity axis","°"],
  ["scanAspect","Scan aspect ratio",""],["scanShear","Scan shear","°"],["sourceSize","Source width","Å"]
];
for(const [key,name,unit] of fields){
  const row = $("parameters").insertRow();
  row.insertCell().textContent=name;
  row.insertCell().textContent=profile[key].toFixed(6)+" "+unit;
  row.title=key;
}
function showFrame(){
  const item=frames[Number($("frame").value)];
  for(const key of ["observed","fitted","residual"]){
    const c=$(key);
    c.width=c.height=item.size;
    const ctx=c.getContext("2d"), image=ctx.createImageData(item.size,item.size);
    const pixels=atob(item[key]);
    for(let i=0;i<pixels.length;i++){
      const v=pixels.charCodeAt(i);
      image.data.set([v,v,v,255],4*i);
    }
    ctx.putImageData(image,0,0);
  }
  $("details").textContent=item.size+" × "+item.size+" px · Shared "+(item.log?"log":"linear")+" scale · Residual RMS "+item.rms.toFixed(3)+" σ";
}
frames.forEach((f,i)=>$("frame").add(new Option(f.name,String(i))));
$("frame").onchange=showFrame;
showFrame();
const slider=$("energy");
slider.min=diagnostics.curve[2].dE;
slider.max=diagnostics.curve[0].dE;
$("minimum").textContent=Number(slider.min).toFixed(3)+" eV";
$("maximum").textContent=Number(slider.max).toFixed(3)+" eV";
const blur=e=>Math.hypot(e/(2.355*200000),profile.dVV,2*profile.dII);
function update(){
  const e=Number(slider.value);
  const c=profile.Cc*blur(profile.dE)/blur(e);
  $("de").value=e.toFixed(4);
  $("cc").value=c.toFixed(4);
  $("width").value=diagnostics.spread_A.toFixed(3);
  slider.setAttribute("aria-valuetext",e.toFixed(4)+" eV, Cc "+c.toFixed(4)+" mm");
}
$("check").textContent="Maximum pixel difference at the two simulated endpoints: "+Math.max(...diagnostics.endpoint_max_delta).toPrecision(3)+". The slider follows the model equation.";
slider.oninput=update;
$("reset").onclick=()=>{slider.value=profile.dE;update()};
$("reset").click();
$("download").onclick=()=>{
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([JSON.stringify($("track").value==="B"?gold.profile:profile,null,2)],{type:"application/json"}));
  link.download=$("track").value==="B"?"gold.profile.json":"mystery-A.profile.json";
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
$("track").onchange=()=>{
  const b=$("track").value==="B";
  $("trackA").hidden=b;
  $("trackB").hidden=!b;
  if(b) $("plot").onchange();
};
$("plot").onchange=()=>{
  const sel=$("plot");
  $("goldImage").alt=sel.selectedOptions[0].textContent+" for experimental gold and TEM-view";
  $("goldImage").src="data:image/png;base64,"+gold[sel.value];
};
$("camera").textContent=gold.camera.toFixed(2)+" mm";
gold.medians.forEach((v,i)=>{
  const row=$("batches").insertRow();
  row.insertCell().textContent=[1,4,16,32][i];
  row.insertCell().textContent=v.toFixed(3);
});
$("track").onchange();
