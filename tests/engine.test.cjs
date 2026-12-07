const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const html = fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const source = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const E = vm.runInNewContext(source+"\nengine;",{Uint8Array,Uint32Array,DataView,Set});
test("aspect ratio, no upscale, minimum pixel",()=>{
 assert.equal(JSON.stringify(E.dimensions(4000,3000,"scale",50)),JSON.stringify({w:2000,h:1500}));
 assert.equal(JSON.stringify(E.dimensions(1200,2400,"edge",1920)),JSON.stringify({w:960,h:1920}));
 assert.equal(E.dimensions(20,30,"edge",1920).h,30);
 assert.equal(E.dimensions(1,1,"scale",1).w,1);
 assert.equal(E.dimensions(100,100,"scale",999).w,100);
 assert.equal(E.clamp("",1,100,50),50);
 assert.equal(E.validOutput(5000,5000),false);
});
test("format and collision-safe filenames",()=>{
 const used=new Set();
 assert.equal(E.mimeFor("image/gif","original"),"image/png");
 assert.equal(E.mimeFor("image/png","image/webp"),"image/webp");
 assert.equal(E.outputName("教室.jpg","image/png",used),"教室_small.png");
 assert.equal(E.outputName("教室.webp","image/png",used),"教室_small_2.png");
 assert.equal(/[\\/:]/.test(E.outputName("../a:b.jpg","image/jpeg")),false);
});
test("CRC32, UTF8 and ZIP central directory",()=>{
 assert.equal(E.crc32(E.utf8("123456789")),0xcbf43926);
 assert.deepEqual(Array.from(E.utf8("日")),Array.from(Buffer.from("日")));
 const p=E.zipParts([{name:"日本.png",bytes:new Uint8Array([1,2,3])},{name:"second.jpg",bytes:new Uint8Array([4,5])}]);
 const v=x=>new DataView(x.buffer,x.byteOffset,x.byteLength);
 assert.equal(v(p[0]).getUint32(0,true),0x04034b50);
 assert.equal(v(p[0]).getUint16(6,true),0x0800);
 assert.equal(v(p[0]).getUint32(14,true),E.crc32(p[1]));
 assert.equal(v(p[5]).getUint32(42,true),p[0].length+p[1].length);
 assert.equal(v(p[6]).getUint16(10,true),2);
 assert.equal(v(p[6]).getUint32(16,true),p.slice(0,4).reduce((s,x)=>s+x.length,0));
 assert.throws(()=>E.zipParts([{name:"../bad",bytes:new Uint8Array(1)}]));
});
test("browser script syntax and unique element IDs",()=>{
 const scripts=Array.from(html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g),m=>m[1]);
 scripts.forEach(s=>new vm.Script(s));
 const ids=Array.from(html.split("<script")[0].matchAll(/\bid="([^"]+)"/g),m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
});
