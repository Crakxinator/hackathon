// Preview by default. Run from the project root. Creation only, claims go through board.sh.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const [wave='1',flag] = process.argv.slice(2);
const rows = readFileSync('docs/C_CREATING.md','utf8').split(/\r?\n/)
  .filter(s=>/^\| (1|ui|integration|export|image|image-ui|hobby|hobby-ui|hobby-ui2) \|/.test(s))
  .map(s=>s.split('|').slice(1,-1).map(c=>c.trim()));
const contracts = readFileSync('docs/B_DEVELOPING.md','utf8');
const folders = {'claude-api':['backend/core/','docs/','frontend/lib/warp','frontend/lib/motions'],'claude-pro':['frontend/','docs/wireframes.md'],
  'codex-pro':['backend/routes/','backend/models/','tests/backend/','frontend/lib/gif'],'codex-free':['tests/spec/','seed/','README.md']};
const tasks = rows.map(([phase,agent,ids,title,files,done,time])=>{
  assert.ok(ids.split(' ').every(id=>contracts.includes('| '+id+' |')));
  assert.ok(files.split(/, | and /).every(file=>folders[agent].some(prefix=>file.startsWith(prefix))));
  assert.ok(done && time);
  return {phase,agent,title:'FrameFlow | '+title,body:'Serves '+ids+'. Files: '+files+'. Done when: '+done+
    '\n\nRead docs/contracts/frameflow.md and docs/D_EVALUATING.md part i. Estimate '+time+'. Run npm run lint and npm test. Follow AGENTS.md.'};
});
assert.equal(new Set(tasks.map(t=>t.title)).size,tasks.length);
assert.equal(new Set(tasks.filter(t=>t.phase==='1').map(t=>t.agent)).size,4);
const selected = wave==='scaffold' ? [{agent:'claude-api',title:'FrameFlow | Kickoff and scaffold',
  body:'Serves S1 S2 S3 S4 S5 S6 S7. Files: docs, scripts, package.json, AGENTS.md, CI, .env.example and .claude/settings.json. Done when: contracts, work queue, run commands and passing scaffold checks are on main.'}]
  : tasks.filter(t=>t.phase===wave);
assert.ok(selected.length,'Choose scaffold, 1, ui, integration, export, image or image-ui');
if (flag !== '--publish') {
  for (const t of selected) console.log(t.agent,t.title,'\n'+t.body);
} else {
  const run=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8'}).trim();
  const gh=(...args)=>run('gh',...args);
  assert.equal(gh('repo','view','--json','nameWithOwner','-q','.nameWithOwner').toLowerCase(),'crakxinator/hackathon');
  if (wave!=='scaffold') {
    run('git','fetch','origin','main');
    run('git','cat-file','-e','origin/main:docs/contracts/frameflow.md');
  }
  const issues = JSON.parse(gh('issue','list','--state','all','--limit','1000','--json','title,url'));
  for(const task of selected) {
    const prior=issues.find(i=>i.title===task.title);
    console.log(task.title,prior?.url ?? gh('issue','create','--title',task.title,'--body',task.body,
      '--label','agent:'+task.agent,'--label','status:todo','--label','type:task'));
  }
}
