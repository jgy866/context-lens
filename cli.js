#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const {compact,limit}=require('./core');
const samples=require('./samples');
const names=['port','build','sync'];
const help=[
  'Context Lens | local log excerpts',
  'node cli.js [FILE | --sample port|build|sync] [--query TEXT] [--budget N] [--json]',
  'node cli.js --bench [--budget N] [--json]',
  'No file? Pipe UTF-8 text to stdin. Default budget 1200 (320 for --bench).',
  'Masking is on. --no-redact disables it. Check before sharing.',
].join('\n');


async function readInput(file){
  const stream=file?fs.createReadStream(file):process.stdin;
  let bytes=0;
  const chunks=[];
  for await(const chunk of stream){
    bytes+=chunk.length;
    if(bytes>limit)throw Error('Maximum input is 1 MiB');
    chunks.push(chunk);
  }
  const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
  if(text.includes('\0'))throw Error('Expected a UTF-8 text log');
  return text;
}

async function main(argv){
  const options={};
  let file,sample,json=false,bench=false;
  while(argv.length){
    const flag=argv.shift();
    const arg=()=>{
      if(!argv.length)throw Error('Missing option value');
      return argv.shift();
    };
    switch(flag){
      case '--help':case '-h':console.log(help);return;
      case '--budget':options.budget=Number(arg());break;
      case '--query':options.query=arg();break;
      case '--no-redact':options.redact=false;break;
      case '--json':json=true;break;
      case '--bench':bench=true;break;
      case '--sample':sample=names.indexOf(arg());if(sample<0)throw Error('Unknown sample');break;
      default:
        if(flag.startsWith('-')||file)throw Error('Unexpected argument. See --help');
        file=flag;
    }
  }
  if(bench){
    if(file||sample!==undefined||options.query!==undefined||options.redact===false)
      throw Error('Use only --budget and --json with --bench');
    const table=samples.benchmark(compact,options.budget??320);
    if(json)console.log(JSON.stringify(table));
    else console.table(table);
    return;
  }
  if(file&&sample!==undefined)throw Error('Choose a file or a sample');
  if(!file&&sample===undefined&&process.stdin.isTTY){console.log(help);return;}
  const raw=sample!==undefined?samples[sample]:await readInput(file);
  const result=compact(raw,options);
  if(options.redact===false)console.error('Warning: masking disabled.');
  if(result.stats.lost)console.error('Omitted error lines: '+result.stats.lost);
  if(result.stats.clipped)console.error('Highest priority line clipped.');
  if(options.query && !result.stats.matches)console.error('Keyword not found.');
  process.stdout.write(json?JSON.stringify(result):result.output);
}
main(process.argv.slice(2)).catch(e=>{
  console.error('Context Lens: '+(e.code||e.message));
  process.exitCode=1;
});
