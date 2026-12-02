// Rebuild the self-contained module pages after editing the shared data/style/runtime.
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('module2.html','utf8');
const data=JSON.parse(fs.readFileSync('revision-data.json','utf8'));
const code=fs.readFileSync('revision-app.js','utf8');
new vm.Script(code);
const css=fs.readFileSync('revision-style.css','utf8');
let template=source.replace(/<style>[\s\S]*?<\/style>/,()=>'<style>'+css+'</style>');
template=template.replace(/<script id="revision-data" type="application\/json">[\s\S]*?<\/script>/,()=>'<script id="revision-data" type="application/json">'+JSON.stringify(data).replace(/<\//g,'<\\/')+'</script>');
template=template.replace(/<script>([\s\S]*?)<\/script>/,()=>'<script>'+code+'</script>');
for(const [file,n] of [['module2.html',2],['module3.html',3],['module5.html',5],['revision-preview.html',2]])fs.writeFileSync(file,template.replace(/data-default="\d"/,`data-default="${n}"`));
console.log('Built all revision modules.');
