#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const studio=require('./pipeline').studio();
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
try {
  const [, ,action,brief,receipt,folder]=process.argv;
  if(action==='check'){
    const {issues,artifacts}=studio.draft(read(brief));
    console.log(JSON.stringify({issues,files:Object.keys(artifacts)},null,2));
    if(issues.length) process.exitCode=1;
  }else if(action==='release' && folder){
    const files=studio.release(read(brief),read(receipt));
    fs.mkdirSync(folder);
    for(const [k,v] of Object.entries(files)) fs.writeFileSync(path.join(folder,k),v,{flag:'wx'});
  }else throw Error();
}catch{
  console.error('Check the brief, approval and destination. Use check BRIEF or release BRIEF RECEIPT NEW_DIRECTORY.');
  process.exitCode=2;
}
