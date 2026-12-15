'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const {compact,limit}=require('./core');
const samples=require('./samples');
function cli(args,input=''){
  return spawnSync(process.execPath,[path.join(__dirname,'cli.js'),...args],{input,encoding:'utf8'});
}

test('empty and blank input',()=>{
  assert.equal(compact('').stats.reduction,0);
  assert.equal(compact('\t\n \n').output,'');
});
test('merge after timestamp normalization; keep original first line',()=>{
  const r=compact('09:12:03  ok\r\n09:12:04  ok\r\n09:12:05  end');
  assert.equal(r.stats.duplicates,1);
  assert.match(r.output,/^L1  09:12:03  ok  ×2\nL3/);
});
test('different numbers stay distinct',()=>{
  assert.equal(compact('ERROR 3000\nERROR 3001').rows.length,2);
});
test('masked fields never appear in JSON, including row metadata',()=>{
  for(const s of ['owner abc@example.org','C:\\Users\\SamplePerson\\app','/home/SamplePerson/log',
    'password="SamplePerson name"','Authorization: Bearer SamplePerson',
    '{"api_key":"SamplePerson"}','session_token=SamplePerson','Cookie: abc=SamplePerson',
    '-----BEGIN PRIVATE KEY-----\nSamplePerson\n-----END PRIVATE KEY-----']){
    const raw='ERROR '+s;
    assert.doesNotMatch(JSON.stringify(compact(raw)),/SamplePerson|abc@example/);
    assert.ok(compact(raw).stats.masked>0);
  }
});
test('can disable masking explicitly',()=>{
  assert.match(compact('x@example.org',{redact:false}).output,/x@example.org/);
});
test('masked rows fold together',()=>{
  const r=compact('a@example.org\nb@example.org');
  assert.equal(r.stats.masked,2);assert.equal(r.rows[0].count,2);
});
test('prioritize literal text and account for omitted errors',()=>{
  const r=compact(samples[0],{budget:64,query:'pid'});
  assert.match(r.output,/PID 6042/);assert.equal(r.stats.lost,1);
  assert.equal(compact('first\nabc\nend',{query:'.*'}).stats.matches,0);
});
test('port evidence includes process, stack, failure and recovery',()=>{
  const r=compact(samples[0]);
  for(const term of ['EADDRINUSE','PID 6042','src/server.js:42','Ready at'])assert.ok(r.output.includes(term));
});
test('Windows and Unix line endings have the same metrics',()=>{
  assert.deepEqual(compact('A\r\nB\r\nC'),compact('A\nB\nC'));
});
test('Unicode budget includes labels, counts and separators',()=>{
  for(const sample of [...samples,'😀'.repeat(500)+'焦点\n结束']){
    for(let budget=32;budget<580;budget+=7){
      const r=compact(sample,{budget,query:'焦点'});
      assert.ok(Array.from(r.output).length<=budget);
      assert.equal(r.stats.after,Array.from(r.output).length);
      assert.ok(r.rows.every((row,i)=>i===0||r.rows[i-1].line<row.line));
      assert.ok(!r.output.includes('\ufffd'));
    }
  }
});
test('oversized prioritized line keeps the keyword near its end',()=>{
  const r=compact('开'.repeat(500)+'最后',{budget:32,query:'最后'});
  assert.equal(r.stats.clipped,true);assert.match(r.output,/最后/);
});
test('bounded input and invalid budgets',()=>{
  for(const budget of [31,3.2,100001,NaN])assert.throws(()=>compact('x',{budget}),RangeError);
  assert.throws(()=>compact('a'.repeat(limit+1)),RangeError);
  assert.throws(()=>compact('\n'.repeat(50000)),RangeError);
});
test('terminal color codes do not hide errors',()=>{
  assert.equal(compact('\x1b[31mERROR\x1b[0m disk').output,'L1  ERROR disk');
});
test('stdin and CLI sample use the same engine',()=>{
  const p=cli(['--budget','320','--json'],samples[2]);
  assert.equal(p.status,0);assert.deepEqual(JSON.parse(p.stdout),compact(samples[2],{budget:320}));
  assert.equal(cli(['--sample','port']).stdout,compact(samples[0]).output);
});
test('CLI rejects invalid input',()=>{
  assert.equal(cli(['--sample','unknown']).status,1);
  assert.equal(cli(['--budget','0'],'oops').status,1);
});
test('benchmark costs and marker counts are bounded',()=>{
  const data=JSON.parse(cli(['--bench','--json']).stdout);
  assert.equal(data.length,3);
  for(const r of data){
    assert.ok(r.used<=r.budget);
    for(const k of ['head','tail','lens'])assert.ok(r[k]>=0&&r[k]<=r.markers);
  }
});
