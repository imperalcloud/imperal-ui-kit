import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const manifest = JSON.parse(fs.readFileSync(new URL('../contracts/imperal-sdk-ui.json', import.meta.url)));
const source = fs.readFileSync(new URL('../src/register-all.ts', import.meta.url), 'utf8');
const validatorSource = fs.readFileSync(new URL('../src/validate.ts', import.meta.url), 'utf8');

const registered = new Set(
  [...source.matchAll(/registerComponent\('([^']+)',\s*[A-Za-z0-9_]+\)/g)].map((match) => match[1].toLowerCase()),
);

const required = new Set(manifest.visualNodeTypes.map((type) => type.toLowerCase()));
const allowedExtra = new Set(Object.keys(manifest.rendererExtensions).map((type) => type.toLowerCase()));
const missing = [...required].filter((type) => !registered.has(type)).sort();
const unexplained = [...registered].filter((type) => !required.has(type) && !allowedExtra.has(type)).sort();

if (missing.length || unexplained.length) {
  if (missing.length) console.error(`Missing SDK visual node types: ${missing.join(', ')}`);
  if (unexplained.length) console.error(`Unexplained renderer node types: ${unexplained.join(', ')}`);
  process.exit(1);
}

// Ensure validator reads enums strictly from contracts/imperal-sdk-ui.json (no hand-coded enum tables)
if (/\b(ENUM_RULES|ARRAY_ITEM_ENUM_RULES)\b/.test(validatorSource)) {
  console.error('Validator must not hardcode ENUM_RULES/ARRAY_ITEM_ENUM_RULES — read contract.propEnums instead.');
  process.exit(1);
}
if (!validatorSource.includes('contract.propEnums')) {
  console.error('Validator must consume contract.propEnums from contracts/imperal-sdk-ui.json.');
  process.exit(1);
}

// Validate propEnums structure against visualNodeTypes
if (!manifest.propEnums || typeof manifest.propEnums !== 'object') {
  console.error('Missing propEnums section in contracts/imperal-sdk-ui.json.');
  process.exit(1);
}
let enumCount = 0;
for (const [nodeType, fieldMap] of Object.entries(manifest.propEnums)) {
  if (!required.has(nodeType.toLowerCase())) {
    console.error(`propEnums references unknown visualNodeType: ${nodeType}`);
    process.exit(1);
  }
  for (const [spec, values] of Object.entries(fieldMap)) {
    if (!Array.isArray(values) || values.length === 0 || values.some((v) => typeof v !== 'string' || !v.length)) {
      console.error(`Invalid enum values list for ${nodeType}.${spec}`);
      process.exit(1);
    }
    if (new Set(values).size !== values.length) {
      console.error(`Duplicate enum values in ${nodeType}.${spec}`);
      process.exit(1);
    }
    enumCount += 1;
  }
}

// Verify every enum value list in contracts/imperal-sdk-ui.json matches the Part 1 tables in phase0/room-nodes-contract-v2.md when present
const contractMdUrl = new URL('../../phase0/room-nodes-contract-v2.md', import.meta.url);
let mdChecked = false;
if (fs.existsSync(contractMdUrl)) {
  const md = fs.readFileSync(contractMdUrl, 'utf8');
  const part1 = md.split('# ЧАСТЬ 2.')[0] ?? md;
  const extractUnion = (sectionPattern, fieldName) => {
    const secIdx = part1.search(sectionPattern);
    if (secIdx === -1) throw new Error(`Section not found in contract md: ${sectionPattern}`);
    const slice = part1.slice(secIdx, secIdx + 6000);
    const rowRe = new RegExp(`^\\|\\s*\`${fieldName}\`\\s*\\|\\s*((?:\\\\.|[^|\\n])+)\\|`, 'm');
    const match = slice.match(rowRe);
    if (!match) throw new Error(`Field row "${fieldName}" not found after ${sectionPattern}`);
    return match[1];
  };
  const extractQuotedLiterals = (text) => [...text.matchAll(/'([a-z0-9_-]+)'/g)].map((m) => m[1]);

  const mdChecks = [
    ['workspaceshell', 'active_view', extractQuotedLiterals(extractUnion(/### 1\.1\.1\. `workspaceshell`/, 'active_view'))],
    ['workspaceshell', 'views[].id', extractQuotedLiterals(extractUnion(/### 1\.1\.1\. `workspaceshell`/, 'views'))],
    ['messagefeed', 'messages[].role', extractQuotedLiterals(extractUnion(/Структура элемента `FeedMessage`/, 'role'))],
    ['messagefeed', 'messages[].kind', extractQuotedLiterals(extractUnion(/Структура элемента `FeedMessage`/, 'kind'))],
    ['diffview', 'hunks[].lines[].kind', extractQuotedLiterals(extractUnion(/### 1\.1\.5\. `diffview`/, 'hunks'))],
    ['canvas', 'nodes[].kind', extractQuotedLiterals(extractUnion(/Структура `CanvasNode`/, 'kind'))],
    ['canvas', 'nodes[].state', extractQuotedLiterals(extractUnion(/Структура `CanvasNode`/, 'state')).slice(0, 4)],
    ['canvas', 'board.color', extractQuotedLiterals(extractUnion(/Структура `CanvasBoard`/, 'color'))],
    ['header', 'badges[].tone', extractQuotedLiterals(extractUnion(/### 1\.2\.2\. `header`/, 'badges'))],
    ['tabs', 'overflow', extractQuotedLiterals(extractUnion(/### 1\.2\.3\. `tabs`/, 'overflow'))],
    ['tabs', 'tabs[].dot_tone', extractQuotedLiterals(extractUnion(/### 1\.2\.3\. `tabs`/, 'tabs'))],
    ['slideover', 'width', extractQuotedLiterals(extractUnion(/### 1\.2\.4\. `slideover`/, 'width'))],
    ['slideover', 'mode', extractQuotedLiterals(extractUnion(/### 1\.2\.4\. `slideover`/, 'mode'))],
    ['timeline', 'items[].color', extractQuotedLiterals(extractUnion(/### 1\.2\.5\. `timeline`/, 'items'))],
    ['timeline', 'turns[].steps[].intent', extractQuotedLiterals(extractUnion(/Структура `TimelineTurn`/, 'steps'))],
    ['timeline', 'active_tasks[].status', extractQuotedLiterals(extractUnion(/Структура `TaskData`/, 'status'))],
    ['timeline', 'processes[].status', extractQuotedLiterals(extractUnion(/Структура `ProcessData`/, 'status'))],
    ['agentpresence', 'status', extractQuotedLiterals(extractUnion(/### 1\.2\.6\. `agentpresence`/, 'status'))],
  ];

  // Confirm gatecard.status in contract md is free-form string (no enum)
  const gateStatusCell = extractUnion(/### 1\.1\.4\. `gatecard`/, 'status');
  if (extractQuotedLiterals(gateStatusCell).length > 0 || manifest.propEnums.gatecard?.status) {
    console.error('gatecard.status must remain free-form string without enum restriction.');
    process.exit(1);
  }

  for (const [nodeType, spec, expected] of mdChecks) {
    const actual = manifest.propEnums[nodeType]?.[spec];
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      console.error(`propEnums mismatch for ${nodeType}.${spec}: contract.json=${JSON.stringify(actual)} vs contract-v2.md=${JSON.stringify(expected)}`);
      process.exit(1);
    }
  }
  mdChecked = true;
}

console.log(
  `contract ok: ${required.size} SDK visual types, ${registered.size} registered types, ${enumCount} propEnums verified${mdChecked ? ' against room-nodes-contract-v2.md' : ''}`,
);

// ─── Zero-Worker ViewSpec & CommandResult Schema Contract Gate (imperal-sdk v6.21.0+) ───
const viewSpecSchema = JSON.parse(
  fs.readFileSync(new URL('../contracts/view_spec.schema.json', import.meta.url), 'utf8'),
);
const commandResultSchema = JSON.parse(
  fs.readFileSync(new URL('../contracts/command_result.schema.json', import.meta.url), 'utf8'),
);
const viewSpecTypesSrc = fs.readFileSync(new URL('../src/view-spec/types.ts', import.meta.url), 'utf8');
const coreTypesSrc = fs.readFileSync(new URL('../src/types.ts', import.meta.url), 'utf8');

if (viewSpecSchema.additionalProperties !== false) {
  console.error('contracts/view_spec.schema.json must enforce additionalProperties: false');
  process.exit(1);
}
if (commandResultSchema.additionalProperties !== false) {
  console.error('contracts/command_result.schema.json must enforce additionalProperties: false');
  process.exit(1);
}

const parseConstArray = (src, name) => {
  const re = new RegExp(`export const ${name}\\s*=\\s*\\[([\\s\\S]*?)\\]\\s*as const`);
  const m = src.match(re);
  if (!m) {
    console.error(`Missing exported const array ${name} in src/view-spec/types.ts`);
    process.exit(1);
  }
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
};

const viewSpecEnumChecks = [
  ['VIEW_LAYOUTS', viewSpecSchema.properties.layout.enum],
  ['VIEW_BLOCK_KINDS', viewSpecSchema.$defs.ViewBlock.properties.kind.enum],
  ['VIEW_COLUMN_KINDS', viewSpecSchema.$defs.ViewColumn.properties.kind.enum],
  ['VIEW_COLUMN_ALIGNS', viewSpecSchema.$defs.ViewColumn.properties.align.enum],
  ['VIEW_FIELD_KINDS', viewSpecSchema.$defs.ViewField.properties.kind.enum],
  ['VIEW_ACTION_VARIANTS', viewSpecSchema.$defs.ViewAction.properties.variant.enum],
  ['VIEW_ACTION_SCOPES', viewSpecSchema.$defs.ViewAction.properties.scope.enum],
  ['VIEW_SOURCE_KINDS', viewSpecSchema.$defs.ViewSource.properties.kind.enum],
  ['VIEW_REFRESH_MODES', viewSpecSchema.properties.refresh.enum],
  ['VIEW_PRIORITIES', viewSpecSchema.properties.priority.enum],
];

for (const [constName, expected] of viewSpecEnumChecks) {
  const actual = parseConstArray(viewSpecTypesSrc, constName);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    console.error(
      `ViewSpec enum mismatch for ${constName}: ui-kit=${JSON.stringify(actual)} vs view_spec.schema.json=${JSON.stringify(expected)}`,
    );
    process.exit(1);
  }
}

// Verify ViewSkeletonHint.variant in src/types.ts matches view_spec.schema.json
const skeletonVariantExpected = viewSpecSchema.$defs.ViewSkeletonHint.properties.variant.enum;
const skeletonTypeMatch = coreTypesSrc.match(/export type ViewSkeletonVariant\s*=([\s\S]*?);/);
if (!skeletonTypeMatch) {
  console.error('Missing ViewSkeletonVariant union in src/types.ts');
  process.exit(1);
}
const skeletonVariantActual = [...skeletonTypeMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
if (JSON.stringify(skeletonVariantActual) !== JSON.stringify(skeletonVariantExpected)) {
  console.error(
    `ViewSkeletonVariant mismatch: src/types.ts=${JSON.stringify(skeletonVariantActual)} vs view_spec.schema.json=${JSON.stringify(skeletonVariantExpected)}`,
  );
  process.exit(1);
}

// Verify every top-level property in view_spec.schema.json and command_result.schema.json exists on ViewSpec / CommandResult
const extractInterfaceFields = (src, ifaceName) => {
  const re = new RegExp(`export interface ${ifaceName}\\s*\\{([\\s\\S]*?)\\n\\}`);
  const m = src.match(re);
  if (!m) {
    console.error(`Missing interface ${ifaceName} in src/view-spec/types.ts`);
    process.exit(1);
  }
  return new Set([...m[1].matchAll(/^\s*([a-zA-Z0-9_]+)\??\s*:/gm)].map((x) => x[1]));
};

const viewSpecFields = extractInterfaceFields(viewSpecTypesSrc, 'ViewSpec');
for (const prop of Object.keys(viewSpecSchema.properties)) {
  if (!viewSpecFields.has(prop)) {
    console.error(`ViewSpec interface is missing schema property "${prop}" from view_spec.schema.json`);
    process.exit(1);
  }
}

const commandResultFields = extractInterfaceFields(viewSpecTypesSrc, 'CommandResult');
for (const prop of Object.keys(commandResultSchema.properties)) {
  if (!commandResultFields.has(prop)) {
    console.error(`CommandResult interface is missing schema property "${prop}" from command_result.schema.json`);
    process.exit(1);
  }
}

// Optional cross-repo SHA-256 parity check with sibling imperal-sdk (when present locally or via IMPERAL_SDK_DIR)
const sdkDir = process.env.IMPERAL_SDK_DIR || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../imperal-sdk');
const sdkSchemasDir = path.join(sdkDir, 'src/imperal_sdk/schemas');
if (fs.existsSync(sdkSchemasDir)) {
  const sha256 = (filePath) => crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
  for (const name of ['view_spec.schema.json', 'command_result.schema.json']) {
    const localFile = new URL(`../contracts/${name}`, import.meta.url).pathname;
    const sdkFile = path.join(sdkSchemasDir, name);
    if (fs.existsSync(sdkFile)) {
      const localHash = sha256(localFile);
      const sdkHash = sha256(sdkFile);
      if (localHash !== sdkHash) {
        console.error(`Schema drift detected for ${name}: ui-kit=${localHash} vs imperal-sdk=${sdkHash}`);
        process.exit(1);
      }
    }
  }
}

console.log(
  `view-spec contract ok: ${viewSpecEnumChecks.length + 1} enums, ${Object.keys(viewSpecSchema.properties).length} ViewSpec fields, ${Object.keys(commandResultSchema.properties).length} CommandResult fields verified`,
);
