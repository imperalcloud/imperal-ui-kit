import fs from 'node:fs';
const forbidden=[/(^|})\s*(html|body|button|input|select|textarea|a|img|svg|\*)\s*[{,]/m,/--color-(red|blue|gray|zinc|green|amber)-/];
for (const file of ['../dist/styles.css', '../dist/workspace.css']) {
  const css = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(css)) throw new Error(`CSS isolation violation in ${file}: ${pattern}`);
  }
  if (file.endsWith('styles.css') && !css.includes('.imperal-ui')) {
    throw new Error('Scoped .imperal-ui boundary missing');
  }
}
console.log('css isolation ok');
