/* Context Lens | one deterministic engine for both the browser and Node. */
(function (root, build) {
  const api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ContextLens = api;
})(globalThis, () => {
  'use strict';
  const size = s => Array.from(s).length;
  const limit = 1024 * 1024;
  const patterns = [
    [/((?:^|[^\w])(?:authorization|proxy-authorization|cookie|set-cookie)\s*["']?\s*[:=]\s*)[^\n]+/gi, '$1[secret]'],
    [/((?:^|[^\w])(?:password|passwd|pwd|(?:[\w-]*[_-])?api[_-]?key|[\w-]*token|secret|client_secret)\b["']?\s*[:=]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\s,;&]+)/gi,'$1[secret]'],
    [/\b(?:bearer\s+[\w.+/=-]+|(?:sk-|gh[pousr]_|github_pat_)[\w-]{9,})/gi,'[secret]'],
    [/(?<![A-Z0-9._%+-])[A-Z0-9._%+-]{1,128}@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[email]'],
    [/((?:[A-Z]:[\\/]Users[\\/]|\/(?:home|Users)\/))[^\\/\s]+/gi,'$1[user]']
  ];
  function classify(line) {
    if (/\b(?:error|fatal|exception|panic|fail(?:ed|ure)?|eaddrinuse|econnrefused|enoent|timeout|traceback)\b|\b\w+(?:Error|Exception)\b|异常|错误|失败|超时/i.test(line)) return 'error';
    if (/\bwarn(?:ing)?\b|警告/i.test(line)) return 'warn';
    if (/^\s*(?:at |File ")|\b(?:PID\s*[:=]?\s*\d+|caused by|exit code|listening|retrying|completed|summary|resolved|ready)\b|完成|恢复/i.test(line)) return 'event';
    return 'info';
  }
  function compact(input, {budget=1200, query='', redact=true}={}) {
    if(typeof input !== 'string' || input.length>limit) throw new RangeError('Input exceeds 1,048,576 UTF-16 units');
    if(!Number.isInteger(budget) || budget<32 || budget>100000) throw new RangeError('Budget must be 32–100000');
    const raw = input.replace(/\r\n?/g,'\n');
    const lines = raw ? raw.split('\n',50001) : [];
    if(lines.length>50000) throw new RangeError('Maximum 50,000 lines');
    const focus = query.trim().toLowerCase();
    const seen = new Map(), rows = [];
    let masked=0, duplicates=0, matches=0, inKey=false;
    lines.forEach((line,i)=>{
      let value=line.replace(/\x1b\[[0-9;]*m/g,'').trimEnd();
      if (redact) {
        if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(value)) inKey=true;
        if (inKey) {
          if (/-----END [A-Z ]*PRIVATE KEY-----/.test(value)) inKey=false;
          value='[private key]'; masked++;
        } else for (const [re, replacement] of patterns) {
          value=value.replace(re, (_,prefix)=>{
            masked++;
            return replacement.replace('$1',()=>prefix);
          });
        }
      }
      if(!value.trim()) return;
      const match=!!focus && value.toLowerCase().includes(focus);
      if(match) matches++;
      const key=value.replace(/^\s*\[?(?:\d{4}-\d\d-\d\d[T ])?\d\d:\d\d:\d\d(?:[.,]\d+)?Z?\]?\s+/,'');
      const existing=seen.get(key);
      if(existing){existing.count++;duplicates++;return;}
      const kind=classify(key);
      const row={line:i+1, value, count:1, match, kind};
      seen.set(key,row);rows.push(row);
    });
    const neighbors=new Set();
    rows.forEach((r,i)=>{
      if(r.match||r.kind==='error'){neighbors.add(i-1);neighbors.add(i+1);}
    });
    rows.forEach((r,i)=>{
      r.rank=r.match ? 7 : r.kind==='error' ? 6 : r.kind==='warn' ? 5 :
        r.kind==='event' ? 4 : neighbors.has(i) ? 3 :
        (i===0 || i===rows.length-1 || r.count>1) ? 2 : 1;
    });
    const chosen=[];
    let left=budget;
    for(const row of rows.filter(r=>r.rank>1).sort((a,b)=>b.rank-a.rank || a.line-b.line)){
      const prefix='L'+row.line+'  ';
      const suffix=row.count>1?'  ×'+row.count:'';
      const room=left-(chosen.length?1:0)-size(prefix+suffix);
      let value=row.value;
      if(room<=0)continue;
      const clipped=size(value)>room;
      if(clipped) {
        if(chosen.length || room<2) continue;
        const chars=Array.from(value);
        let start=0;
        if(row.match) {
          const ix=value.toLowerCase().indexOf(focus);
          start=Math.min(chars.length-room+2,Math.max(0,size(value.slice(0,ix))-Math.floor(room/4)));
        }
        const available=room-(start?1:0);
        if(start && chars.length-start<=available) value='…'+chars.slice(-available).join('');
        else value=(start?'…':'')+chars.slice(start,start+available-1).join('')+'…';
      }
      const text=prefix+value+suffix;
      left-=size(text)+(chosen.length?1:0);
      chosen.push({...row,value,clipped,text});
    }
    chosen.sort((a,b)=>a.line-b.line);
    const output=chosen.map(r=>r.text).join('\n');
    const before=size(raw),after=size(output);
    const kept=new Set(chosen.map(r=>r.line));
    const lost=rows.filter(r=>r.kind==='error'&&!kept.has(r.line)).length;
    return {output,rows:chosen,stats:{before,after,lines:lines.length,kept:chosen.length,
      duplicates,masked,matches,lost,clipped:chosen.some(r=>r.clipped),
      reduction:before?Math.round(1000*(1-after/before))/10:0}};
  }
  return {compact,limit};
});
