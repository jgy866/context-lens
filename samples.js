/* Synthetic logs only. */
(function(root) {
  const stamp = (n,s) => '09:41:'+String(10+n).padStart(2,'0')+'  '+s;
  const repeat=(n,s)=>Array(n).fill(s);
  const samples = [
    ['INFO   Starting dev server · workspace /demo',
     'DEBUG  Reading config from /home/demo/app/config.json',
     'INFO   Runtime node v22.11.0',
     'DEBUG  Scanning workspace packages',
     ...repeat(4,'DEBUG  Checking port 3000'),
     'WARN   Port 3000 is already in use',
     'ERROR  listen EADDRINUSE 127.0.0.1:3000',
     '    at Server.listen (node:net:2102:7)',
     '    at startServer (src/server.js:42:11)',
     'INFO   Owner PID 6042 · node.exe',
     'DEBUG  Contact maintainer demo@example.org',
     ...repeat(8,'DEBUG  Waiting for server to release socket'),
     'INFO   Retrying on port 3001',
     'DEBUG  Loading route /',
     'DEBUG  Loading route /settings',
     'DEBUG  Loading route /dashboard',
     'INFO   Ready at http://localhost:3001'],
    ['INFO   Build started · desktop release',
     ...Array.from({length:12},(_,i)=>'DEBUG  Compiling view '+(i+1)+' of 12'),
     'WARN   Source maps disabled for release',
     'INFO   Compiling dashboard',
     "ERROR  Cannot find module './Chart' in src/Home.tsx:18",
     "    at resolve (tools/build.js:66:12)",
     'INFO   Found src/chart.tsx',
     ...repeat(6,'DEBUG  Waiting for worker to exit'),
     'ERROR  Build failed with exit code 1'],
    ['INFO   正在导入课程笔记',
     'DEBUG  本地路径 C:\\Users\\Demo\\Notes\\lesson.md',
     ...repeat(9,'INFO   正在同步索引'),
     'WARN   第 4 页缺少标题',
     'INFO   处理附件 lecture.png',
     'ERROR  图片读取超时，准备重试',
     'DEBUG  文件大小 2.1 MB',
     'INFO   联系人 student@example.org',
     ...repeat(7,'DEBUG  正在等待队列'),
     'INFO   附件读取恢复',
     'INFO   导入完成，共 24 页']
  ].map(lines=>lines.map((s,i)=>stamp(i,s)).join('\n'));
  samples.markers=[
    ['EADDRINUSE','127.0.0.1:3000','PID 6042','port 3001'],
    ["Cannot find module './Chart'",'Home.tsx:18','build.js:66','exit code 1'],
    ['第 4 页缺少标题','图片读取超时','附件读取恢复','共 24 页']
  ];
  samples.benchmark=(compact,budget)=>samples.map((sample,i)=>{
    const result=compact(sample,{budget});
    const chars=Array.from(sample);
    const score=text=>samples.markers[i].filter(m=>text.includes(m)).length;
    return {sample:['port','build','sync'][i],budget,markers:samples.markers[i].length,
      head:score(chars.slice(0,budget).join('')),tail:score(chars.slice(-budget).join('')),
      lens:score(result.output),used:result.stats.after};
  });
  if(typeof module!=='undefined'&&module.exports)module.exports=samples;
  else root.lensSamples=samples;
})(globalThis);
