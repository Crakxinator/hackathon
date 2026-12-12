import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

function check(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, {withFileTypes:true})) {
    if (['dist','build','node_modules'].includes(entry.name)) continue;
    const file = join(dir,entry.name);
    if (entry.isDirectory()) check(file);
    else if (/\.[cm]?js$/.test(file)) execFileSync(process.execPath,['--check',file],{stdio:'inherit'});
  }
}
for (const dir of ['scripts','frontend','backend','tests']) check(dir);
