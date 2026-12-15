'use strict';
const $=id=>document.getElementById(id);
const icons={
  chart:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
  shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z M8 12l3 3 5-6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  layers:'M2 7 12 2l10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  down:'M6 9l6 6 6-6',arrow:'M3 12h17m-6-6 6 6-6 6',
  upload:'M12 16V3M6 9l6-6 6 6M3 15v5h18v-5',
  download:'M12 3v12M6 9l6 6 6-6M3 16v5h18v-5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  terminal:'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',
  filter:'M3 5h18M6 10h12M9 15h6M11 20h2',
  copy:'M9 9h12v12H9zM15 5V3H3v12h2',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  x:'M6 6l12 12M6 18 18 6'
};
for(const el of document.querySelectorAll('[data-icon]')){
  el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>';
}
const labels={
  bench:['效果对比','Compare'],benchTitle:['关键线索保留测试','Evidence retention test'],
  method:['用相同字符预算处理三组内置日志。每组预设 4 条线索，完整保留一条计 1 分。拖动滑块，比较三种方法。','Three built-in logs, four markers each. Each complete marker scores one point. Drag to compare equal character budgets.'],
  criteria:['查看 12 条评分线索','View all 12 markers'],
  caveat:['仅测试内置合成样例，不代表真实故障定位成功率。','Synthetic examples only. This test does not measure diagnostic accuracy.'],
  head:['截取开头','First characters'],tail:['截取末尾','Last characters'],lens:['Context Lens','Context Lens'],
  local:['仅在本机处理','Processed locally'],help:['使用指南','Guide'],title:['日志精简工作台','Log workspace'],
  demo:['选择示例','Select a sample'],custom:['自定义日志','Custom log'],port:['示例 · 端口冲突','Demo · Port conflict'],
  build:['示例 · 构建失败','Demo · Build failure'],sync:['示例 · 笔记同步','Demo · Note sync'],
  import:['导入文件','Import file'],saved:['字符减少','Fewer characters'],growth:['字符增加','More characters'],
  chars:['输入 → 输出字符','Input → output chars'],dupes:['重复行合并','Duplicates folded'],masks:['脱敏命中','Masks applied'],
  focus:['优先保留关键词，例如 PID','Prioritize a keyword, e.g. PID'],budget:['字符预算','Char budget'],redact:['自动脱敏','Auto-mask'],
  raw:['原始日志','Source log'],result:['精简结果','Extract'],clear:['清空','Clear'],copy:['复制结果','Copy'],
  download:['导出精简文本','Download extract'],trace:['点击行号定位原文','Click a line number to locate it'],
  disclaimer:['字符数按 Unicode 码点计算，分享前请复查脱敏结果。','Counts use Unicode code points. Check the result before sharing.'],
  paste:['在这里粘贴日志，或导入文件…','Paste a log or import a file…'],empty:['输入日志后，这里会显示精简结果。','Paste a log to see the extract.'],
  close:['关闭','Close'],editing:['手动输入','Manual input'],example:['内置示例','Sample data'],copied:['已复制精简结果','Extract copied'],
  unsafe:['脱敏已关闭，请勿分享含隐私或凭证的内容。','Masking is off. Do not share personal data or credentials.'],
  tooLarge:['日志过长，请分段处理（最多 1 MiB 文件、50,000 行）。','Split the log into smaller chunks (1 MiB file, 50,000 lines max).'],
  invalid:['字符预算请输入 32 到 100000 的整数。','Enter an integer between 32 and 100000.'],
  missing:['没有匹配的关键词，当前显示常规精简结果。','No keyword matches. Showing the standard extract.'],
  lost:['预算不足，未保留的错误行数为 ','Budget too small. Omitted error rows: '],
  clipped:['首要行已截短，请增大预算查看完整内容。','The highest priority line was clipped. Increase the budget for details.'],
  replace:['要用新内容替换当前输入吗？','Replace your current input?'],
  discard:['确认清空当前输入？','Clear the current input?'],
  fileBad:['无法读取，请使用 UTF-8 纯文本文件。','Choose a readable UTF-8 text file.'],
  manual:['自动复制不可用，请按 Ctrl+C 复制已选中的文本。','Press Ctrl+C to copy the selected text.'],
  locate:['定位原始行','Locate source line'], off:['已关闭','Off']
};
let en=false, result=null, activeSample='0', fileName='', timer, delayed;
const t=k=>labels[k][+en];
const source=$('source'), output=$('output');
const fmt=n=>n.toLocaleString('en-US');
function element(tag,text,cls){
  const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;
}
function toast(message){
  clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,3100);
}
function guide(){
  const notes=en?[
    ['1. Start with a sample','Paste a log, import a UTF-8 text file up to 1 MiB, or try a built-in example. All processing stays in this tab. No model calls or telemetry.'],
    ['2. Choose what matters','Exact keyword matches come first, then errors, warnings, events and neighboring context. A keyword changes priority, not the filter. Only one literal phrase is used.'],
    ['3. Check the evidence','Repeated lines are merged after masking and removing leading timestamps for comparison. ×N counts occurrences. Click L12 to inspect original line 12. Output stays in source order.'],
    ['4. Share carefully','The budget includes line labels, spaces and LF separators. Character counts are not model token counts. Patterns can miss secrets. Review before you copy or download.'],
    ['Command line','From this project folder, run with Node.js 18 or later.']
  ]:[
    ['1. 载入日志','粘贴日志、导入不超过 1 MiB 的 UTF-8 文本，或选择内置示例。全部处理都在当前页面完成，无需调用模型。'],
    ['2. 设定优先级','优先保留关键词命中行，其次是错误、警告、关键事件和相邻上下文。关键词按一段连续文本匹配，不会过滤掉所有未命中的行。'],
    ['3. 核对原文','脱敏后忽略行首时间戳比较重复行。×N 表示总出现次数。结果按原文次序排列，点击 L12 即可选中原文第 12 行。'],
    ['4. 分享前复查','字符预算包括行号、空格和换行。字符数不能直接换算成模型 Token。脱敏规则可能漏掉敏感内容，复制或下载前请复查。'],
    ['命令行用法','在项目目录下使用 Node.js 18 或更高版本运行。']
  ];
  $('prose').replaceChildren(...notes.flatMap(([a,b])=>[element('b',a),element('p',b)]),element('code','node cli.js --sample port --query PID --budget 400'));
}
function language(){
  document.documentElement.lang=en?'en':'zh-CN';
  document.title='Context Lens · '+t('title');
  $('language').textContent=en?'中文':'EN';
  document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
  document.querySelectorAll('[data-label]').forEach(e=>{
    e.title=t(e.dataset.label);e.setAttribute('aria-label',e.title);
  });
  $('help').setAttribute('aria-label',t('help'));
  $('query').placeholder=t('focus');source.placeholder=t('paste');
  guide();render();
}
// Original line illustration. The width of the outgoing bundle reflects the retained fraction.
function draw(ratio){
  const svg=$('ribbon');
  let art='<defs><linearGradient id="ink"><stop stop-color="#506cff" stop-opacity="0"/><stop offset=".38" stop-color="#587eff"/><stop offset=".78" stop-color="#65d9ff"/><stop offset="1" stop-color="#8cfbe1"/></linearGradient><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".8" fill="#82b6ff" opacity=".32"/></pattern></defs><rect width="100%" height="100%" fill="url(#dots)"/>';
  for(let i=0;i<48;i++){
    const f=i/47, y=10+130*f, end=73+(f-.5)*(12+65*ratio);
    const curve='M0 '+y+' C100 '+(y+45*Math.cos(f*5))+' 145 '+(-85+220*f)+' 240 '+(38+76*f)+' S365 '+(104-90*f)+' 425 '+end+' Q465 '+(end+4)+' 528 '+end;
    art+='<path d="'+curve+'" fill="none" stroke="url(#ink)" stroke-width="'+(i%6?0.9:1.6)+'" opacity="'+(.32+.54*Math.pow(Math.cos(i),2))+'"/>';
    if(i%3===0)art+='<circle cx="240" cy="'+(38+76*f)+'" r="1.25" fill="#b8eaff"/>';
  }
  for(let i=0;i<28;i++){
    const x=(i*113)%396+85,y=(i*37)%130+10;
    art+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%4===0?2:1)+'" fill="#adf5fe" opacity=".78"/>';
  }
  svg.innerHTML=art;
}
function locate(line,row){
  const lines=source.value.split('\n');
  const pos=lines.slice(0,line-1).reduce((n,s)=>n+s.length+1,0);
  source.focus({preventScroll:true});source.setSelectionRange(pos,pos+lines[line-1].length);
  source.scrollTop=Math.max(0,(line-1)*parseFloat(getComputedStyle(source).lineHeight)-source.clientHeight/3);
  source.scrollLeft=0; $('gutter').scrollTop=source.scrollTop;
  output.querySelector('.selected')?.classList.remove('selected');row.classList.add('selected');
}
function render(){
  clearTimeout(delayed);
  const budget=$('budget').valueAsNumber,redact=$('redact').checked,query=$('query').value;
  const notes=[];
  result=null;
  if(!$('budget').value||!$('budget').validity.valid)notes.push(t('invalid'));
  else try{result=ContextLens.compact(source.value,{budget,query,redact});}
  catch(error){if(!(error instanceof RangeError))throw error;notes.push(t('tooLarge'));}
  const s=result?.stats||{before:0,after:0,lines:0,kept:0,masked:0,duplicates:0,reduction:0};
  if(!redact)notes.push(t('unsafe'));
  if(result && query.trim() && !s.matches)notes.push(t('missing'));
  if(s.lost)notes.push(t('lost')+s.lost);
  if(s.clipped)notes.push(t('clipped'));
  $('notice').textContent=notes.join('  ');$('notice').hidden=!notes.length;
  for(const k of ['before','after','masked','duplicates'])$(k).textContent=result?fmt(s[k]):'—';
  if(!redact)$('masked').textContent=t('off');
  $('deltaLabel').textContent=t(s.reduction<0?'growth':'saved');
  $('reduction').textContent=result?Math.abs(s.reduction)+'%':'—';
  draw(Math.min(1,s.after/Math.max(1,s.before)));
  const count=n=>fmt(n)+(en?(n===1?' line':' lines'):' 行');
  $('lineCount').textContent=count(s.lines);$('outCount').textContent=count(s.kept);
  $('usage').textContent=result?fmt(s.after)+' / '+fmt(budget):'—';
  $('origin').textContent=activeSample!==''?t('example'):fileName||t('editing');
  if($('gutter').dataset.n!==String(s.lines)){
    $('gutter').textContent=Array.from({length:Math.max(1,s.lines)},(_,i)=>i+1).join('\n');
    $('gutter').dataset.n=s.lines;
  }
  $('gutter').scrollTop=source.scrollTop;
  $('copy').disabled=$('download').disabled=!result?.output;
  output.replaceChildren();
  if(!result?.output)output.append(element('p',result?t('empty'):notes[0],'empty'));
  else for(const r of result.rows){
    const row=element('div','','row '+r.kind+(r.match?' matched':''));
    const link=element('button','L'+r.line);
    link.title=t('locate')+' '+r.line;
    link.onclick=()=>locate(r.line,row);
    const code=element('code',r.value);
    if(r.count>1)code.append(element('em','  ×'+r.count));
    row.append(link,code);output.append(row);
  }
  output.scrollTop=0;
}
function dirty(){return activeSample==='' && source.value!=='';}
function load(value,sample='',name=''){
  activeSample=sample;$('sample').value=sample;fileName=name;
  source.value=value;source.scrollTop=source.scrollLeft=0;$('query').value='';render();
}
$('sample').onchange=()=>{
  const val=$('sample').value;
  if(dirty()&&!confirm(t('replace'))){$('sample').value=activeSample;return;}
  load(lensSamples[val],val);
};
source.oninput=()=>{
  activeSample=$('sample').value=fileName='';
  $('copy').disabled=$('download').disabled=true;
  clearTimeout(delayed);delayed=setTimeout(render,100);
};
source.onscroll=()=>$('gutter').scrollTop=source.scrollTop;
$('query').oninput=$('budget').oninput=$('redact').onchange=render;
$('lang').onclick=()=>{en=!en;language();};
$('help').onclick=()=>$('guide').showModal();
$('close').onclick=()=>$('guide').close();
$('clear').onclick=()=>{if(!dirty()||confirm(t('discard'))){load('');source.focus();}};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value='';
  if(!f)return;
  if(f.size>ContextLens.limit)return toast(t('tooLarge'));
  try{
    const val=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
    if(val.includes('\0'))throw Error();
    if(val.split(/\r\n?|\n/).length>50000)return toast(t('tooLarge'));
    if(!dirty()||confirm(t('replace')))load(val,'',f.name);
  }catch{toast(t('fileBad'));}
};
$('copy').onclick=async()=>{
  if(!result?.output)return;
  const text=result.output;
  try{await navigator.clipboard.writeText(text);toast(t('copied'));}
  catch{
    const scratch=element('textarea','');scratch.value=text;output.replaceChildren(scratch);
    scratch.select();let ok=false;
    try{ok=document.execCommand('copy');}catch{}
    if(ok){render();toast(t('copied'));}
    else{scratch.onblur=render;toast(t('manual'));}
  }
};
$('download').onclick=()=>{
  if(!result?.output)return;
  const a=element('a','');a.href=URL.createObjectURL(new Blob([result.output],{type:'text/plain;charset=utf-8'}));
  a.download='context-lens.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
function compare(){
  const n=Number($('slider').value);
  $('sliderValue').textContent=fmt(n);
  const table=lensSamples.benchmark(ContextLens.compact,n);
  $('scores').replaceChildren();
  $('markers').replaceChildren();
  for(const key of ['head','tail','lens']){
    const metric=element('div','','measure');
    const points=table.reduce((sum,row)=>sum+row[key],0);
    const gauge=element('progress','');
    gauge.max=12;gauge.value=points;gauge.setAttribute('aria-label',t(key));
    metric.append(element('span',t(key)),gauge,element('strong',points+' / 12'));
    $('scores').append(metric);
  }
  table.forEach((row,i)=>{
    $('markers').append(element('b',t(row.sample)),element('code',lensSamples.markers[i].join('  ·  ')));
  });
}
$('bench').onclick=()=>{compare();$('compare').showModal();};
$('closeBench').onclick=()=>$('compare').close();
$('slider').oninput=compare;
source.value=lensSamples[0];language();
