// load game sources (<70_) in a vm, like tools/course-map.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const R=path.resolve(__dirname,'../..');
const files=fs.readdirSync(R+'/vendor').filter(f=>f.endsWith('.js')).sort().map(f=>R+'/vendor/'+f)
 .concat(fs.readdirSync(R+'/src').filter(f=>f.endsWith('.js')&&f<'70_').sort().map(f=>R+'/src/'+f));
const noop=()=>{};
const fakeCanvas=()=>{const cv={width:0,height:0,style:{}};const ctx=new Proxy({},{get:(o,k)=>{
 if(k==='createImageData')return(w,h)=>{if(typeof w==='object'){h=w.height;w=w.width;}return{width:w,height:h,data:new Uint8ClampedArray(w*h*4)}};
 if(k==='getImageData')return(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
 if(k==='createRadialGradient'||k==='createLinearGradient'||k==='createPattern')return()=>({addColorStop:noop});
 if(k==='measureText')return()=>({width:0}); if(k==='canvas')return cv; return k in o?o[k]:noop;},set:(o,k,v)=>{o[k]=v;return true}});cv.getContext=()=>ctx;return cv;};
class ImageData{constructor(d,w,h){this.data=d;this.width=w;this.height=h}}
const sb={console,Math,performance,ImageData,document:{createElement:fakeCanvas},API:null};
vm.createContext(sb);
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nAPI={buildCourse,MODEL_DEFS,Vox,vRail,vKicker,COURSES,vRider,hashf,mulberry32,shadeCol,PROPS:typeof PROPS!=="undefined"?PROPS:null};',sb);
module.exports=sb.API;
