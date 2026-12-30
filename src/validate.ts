import contract from '../contracts/imperal-sdk-ui.json';
import type { UINode } from './types';

export type ValidationSource = 'author' | 'kernel' | 'host';

export type ValidationIssueCode =
  | 'INVALID_NODE'
  | 'UNKNOWN_TYPE'
  | 'DEPRECATED_TYPE'
  | 'DEPRECATED_ALIAS'
  | 'KERNEL_OWNED_FIELD'
  | 'FORBIDDEN_CHILD'
  | 'INVALID_ENUM'
  | 'INVALID_PROP'
  | 'UNSAFE_URL'
  | 'CYCLIC_REFERENCE'
  | 'MAX_DEPTH_EXCEEDED'
  | 'MAX_NODES_EXCEEDED';

export interface ValidationIssue {
  path: string;
  code: ValidationIssueCode;
  severity: 'error' | 'warning';
  message: string;
  got?: unknown;
  expected?: readonly string[];
  suggestion: string;
}

export interface ValidateUITreeOptions {
  /** Who authored this tree. 'author' forbids kernelOwnedFields and deprecated types. */
  source?: ValidationSource;
  /** Strip kernelOwnedFields in the returned sanitized tree when source === 'author'. Default: true. */
  stripKernelOwned?: boolean;
  /** Allow deprecated node types (e.g. 'html') for legacy compatibility. Default: source !== 'author'. */
  allowDeprecated?: boolean;
  /** Maximum tree depth. Default: 24. */
  maxDepth?: number;
  /** Maximum total UINodes. Default: 2000. */
  maxNodes?: number;
}

export interface ValidateUITreeResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  strippedFields: string[];
  sanitized: UINode | null;
  stats: {
    nodeCount: number;
    maxDepth: number;
  };
}

const VISUAL_TYPES = new Set(contract.visualNodeTypes.map((t) => t.toLowerCase()));
const DEPRECATED_TYPES = new Set(contract.deprecatedNodeTypes.map((t) => t.toLowerCase()));
const RENDERER_EXTENSIONS = new Set(Object.keys(contract.rendererExtensions).map((t) => t.toLowerCase()));
const CLIENT_EVENTS = new Set(contract.clientEvents);
const KERNEL_OWNED_MAP: Record<string, readonly string[]> = contract.kernelOwnedFields;
const KERNEL_OWNED_SET_MAP: Record<string, ReadonlySet<string>> = Object.fromEntries(
  Object.entries(KERNEL_OWNED_MAP).map(([type, fields]) => [type, new Set(fields)]),
);
const PROP_ENUMS_MAP: Record<string, Record<string, readonly string[]>> = contract.propEnums;

const ALIAS_CANONICAL: Record<string, string> = {
  row: 'stack',
  column: 'stack',
  data_table: 'datatable',
  radio_group: 'radiogroup',
  workspace_shell: 'workspaceshell',
  message_feed: 'messagefeed',
  message_composer: 'messagecomposer',
  gate_card: 'gatecard',
  diff_view: 'diffview',
  morphingcard: 'morphingstate',
  morphing_state: 'morphingstate',
  morphing_card: 'morphingstate',
};

const FORBIDDEN_ANCESTORS: Record<string, ReadonlySet<string>> = {
  workspaceshell: new Set(['card', 'button', 'form', 'messagefeed', 'gatecard', 'dialog', 'modal', 'slideover']),
  form: new Set(['button', 'form']),
  button: new Set(['button']),
};

const EVENT_NAMESPACES = ['workspace.', 'message.', 'gate.', 'canvas.', 'tabs.', 'slideover.', 'task.'];
const URL_PROPS: Record<string, readonly string[]> = {
  link: ['href', 'url'],
  image: ['src'],
  audio: ['src'],
  video: ['src'],
};

const SINGLE_NODE_SLOTS = ['header', 'left_rail', 'center', 'right_dock', 'content', 'footer', 'trailing_action', 'fallback'] as const;
const ARRAY_NODE_SLOTS = ['children', 'actions'] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isUINodeLike(v: unknown): v is UINode {
  return isRecord(v) && typeof v.type === 'string';
}

function isSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  // Reject ASCII control characters (prevents tab/newline obfuscated schemes like "java\tscript:").
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  // Internal route: single leading '/' NOT followed by '/' (protocol-relative) or '\' (backslash bypass).
  if (trimmed.startsWith('/')) {
    return trimmed.length === 1 || (trimmed[1] !== '/' && trimmed[1] !== '\\');
  }
  if (trimmed.startsWith('#') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return true;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('mailto:')) {
    return true;
  }
  // Reject http://, javascript:, data:, vbscript:, backslash-prefixed paths, and any other explicit scheme.
  if (trimmed.startsWith('\\')) return false;
  return !trimmed.includes(':');
}

function collectValuesAtSpec(
  root: Record<string, unknown>,
  spec: string,
  basePath: string,
): Array<{ path: string; value: unknown }> {
  const segments = spec.split('.');
  const out: Array<{ path: string; value: unknown }> = [];

  function walk(current: unknown, idx: number, curPath: string): void {
    if (!isRecord(current)) return;
    const seg = segments[idx];
    const isArray = seg.endsWith('[]');
    const key = isArray ? seg.slice(0, -2) : seg;
    if (!Object.prototype.hasOwnProperty.call(current, key)) return;
    const nextVal = current[key];

    if (isArray) {
      if (!Array.isArray(nextVal)) return;
      for (let i = 0; i < nextVal.length; i++) {
        const elemPath = `${curPath}.${key}[${i}]`;
        if (idx === segments.length - 1) {
          out.push({ path: elemPath, value: nextVal[i] });
        } else {
          walk(nextVal[i], idx + 1, elemPath);
        }
      }
      return;
    }

    const nextPath = `${curPath}.${key}`;
    if (idx === segments.length - 1) {
      out.push({ path: nextPath, value: nextVal });
    } else {
      walk(nextVal, idx + 1, nextPath);
    }
  }

  walk(root, 0, basePath);
  return out;
}

function isKernelOwnedSpec(canonicalType: string, spec: string): boolean {
  const owned = KERNEL_OWNED_SET_MAP[canonicalType];
  if (!owned) return false;
  if (owned.has(spec)) return true;
  // Also treat subfields of a kernel-owned array/object (e.g. "turns[].steps[].intent" when "turns" is kernel-owned) as kernel-owned.
  const topKey = spec.split('.')[0].replace(/\[\]$/, '');
  return owned.has(topKey);
}

function suggestCanonicalState(got: unknown, expected: readonly string[]): string {
  if (expected.includes('work') && typeof got === 'string') {
    const low = got.toLowerCase();
    if (['active', 'running', 'thinking', 'executing', 'busy'].includes(low)) return 'work';
    if (['waiting', 'pending', 'blocked', 'approval'].includes(low)) return 'wait';
    if (['error', 'failed', 'crashed'].includes(low)) return 'fail';
    if (['done', 'completed', 'ready', 'offline'].includes(low)) return 'idle';
  }
  return expected[0] ?? '';
}

function applyKernelOwnedChecks(
  canonicalType: string,
  props: Record<string, unknown>,
  nodePath: string,
  strip: boolean,
  errors: ValidationIssue[],
  strippedFields: string[],
): void {
  const owned = KERNEL_OWNED_MAP[canonicalType];
  if (!owned || owned.length === 0) return;

  for (const spec of owned) {
    const arrayIdx = spec.indexOf('[].');
    if (arrayIdx === -1) {
      if (Object.prototype.hasOwnProperty.call(props, spec) && props[spec] !== undefined) {
        const fieldPath = `${nodePath}.props.${spec}`;
        errors.push({
          path: fieldPath,
          code: 'KERNEL_OWNED_FIELD',
          severity: 'error',
          message: `Field "${spec}" on "${canonicalType}" is owned by the kernel/gateway and cannot be set by an author.`,
          got: props[spec],
          suggestion: `Remove "${spec}" from "${canonicalType}" props; the kernel/gateway populates it.`,
        });
        if (strip) {
          delete props[spec];
          strippedFields.push(fieldPath);
        }
      }
    } else {
      const arrayProp = spec.slice(0, arrayIdx);
      const itemField = spec.slice(arrayIdx + 3);
      const arr = props[arrayProp];
      if (!Array.isArray(arr)) continue;
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i];
        if (!isRecord(item)) continue;
        if (Object.prototype.hasOwnProperty.call(item, itemField) && item[itemField] !== undefined) {
          const fieldPath = `${nodePath}.props.${arrayProp}[${i}].${itemField}`;
          errors.push({
            path: fieldPath,
            code: 'KERNEL_OWNED_FIELD',
            severity: 'error',
            message: `Field "${arrayProp}[].${itemField}" on "${canonicalType}" is owned by the kernel/gateway and cannot be set by an author.`,
            got: item[itemField],
            suggestion: `Remove "${itemField}" from "${arrayProp}[${i}]"; the kernel/gateway populates it.`,
          });
          if (strip) {
            delete item[itemField];
            strippedFields.push(fieldPath);
          }
        }
      }
    }
  }
}

/**
 * Deterministically validates a declarative UINode tree against Part 1 contract
 * (`contracts/imperal-sdk-ui.json`), enforcing known types, nesting rules, enums,
 * URL safety, client event names, and kernel-owned field boundaries.
 */
export function validateUITree(
  tree: unknown,
  options: ValidateUITreeOptions = {},
): ValidateUITreeResult {
  const source: ValidationSource = options.source ?? 'author';
  const stripKernelOwned = options.stripKernelOwned ?? source === 'author';
  const allowDeprecated = options.allowDeprecated ?? source !== 'author';
  const maxDepth = options.maxDepth ?? 24;
  const maxNodes = options.maxNodes ?? 2000;

  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const strippedFields: string[] = [];
  const stats = { nodeCount: 0, maxDepth: 0 };
  const visiting = new WeakSet<object>();

  function visit(raw: unknown, path: string, depth: number, ancestors: string[]): UINode | null {
    if (!isRecord(raw) || typeof raw.type !== 'string' || !raw.type.trim()) {
      errors.push({
        path,
        code: 'INVALID_NODE',
        severity: 'error',
        message: 'Node must be an object with a non-empty string "type".',
        got: raw,
        suggestion: 'Provide an object like { "type": "Text", "props": { "content": "..." } }.',
      });
      return null;
    }

    if (visiting.has(raw)) {
      errors.push({
        path,
        code: 'CYCLIC_REFERENCE',
        severity: 'error',
        message: 'Cyclic reference detected in UI tree.',
        suggestion: 'Break circular node references so the UI tree is acyclic.',
      });
      return null;
    }

    stats.nodeCount += 1;
    if (depth > stats.maxDepth) stats.maxDepth = depth;

    if (depth > maxDepth) {
      errors.push({
        path,
        code: 'MAX_DEPTH_EXCEEDED',
        severity: 'error',
        message: `Tree depth ${depth} exceeds limit ${maxDepth}.`,
        got: depth,
        suggestion: `Flatten nested containers so tree depth stays <= ${maxDepth}.`,
      });
      return null;
    }

    if (stats.nodeCount > maxNodes) {
      errors.push({
        path,
        code: 'MAX_NODES_EXCEEDED',
        severity: 'error',
        message: `Total node count exceeds limit ${maxNodes}.`,
        got: stats.nodeCount,
        suggestion: `Paginate or summarize data so total nodes stay <= ${maxNodes}.`,
      });
      return null;
    }

    visiting.add(raw);

    const rawType = raw.type;
    const lowered = rawType.toLowerCase();
    const canonical = ALIAS_CANONICAL[lowered] ?? lowered;

    if (!VISUAL_TYPES.has(lowered) && !RENDERER_EXTENSIONS.has(lowered)) {
      errors.push({
        path: `${path}.type`,
        code: 'UNKNOWN_TYPE',
        severity: 'error',
        message: `Unknown UI node type "${rawType}".`,
        got: rawType,
        suggestion: 'Use a component type listed in contracts/imperal-sdk-ui.json (visualNodeTypes).',
      });
    } else if (ALIAS_CANONICAL[lowered] && source === 'author') {
      warnings.push({
        path: `${path}.type`,
        code: 'DEPRECATED_ALIAS',
        severity: 'warning',
        message: `Type "${rawType}" is a legacy alias for "${canonical}".`,
        got: rawType,
        expected: [canonical],
        suggestion: `Replace type "${rawType}" with canonical "${canonical}".`,
      });
    }

    if (DEPRECATED_TYPES.has(canonical)) {
      if (!allowDeprecated) {
        errors.push({
          path: `${path}.type`,
          code: 'DEPRECATED_TYPE',
          severity: 'error',
          message: `Node type "${rawType}" is deprecated for AI-authored trees.`,
          got: rawType,
          suggestion: 'Replace "html" with "Markdown", "Card", "KeyValue", or "Stack".',
        });
      } else {
        warnings.push({
          path: `${path}.type`,
          code: 'DEPRECATED_TYPE',
          severity: 'warning',
          message: `Node type "${rawType}" is deprecated and kept for backwards compatibility only.`,
          got: rawType,
          suggestion: 'Prefer "Markdown", "Card", "KeyValue", or "Stack" in new views.',
        });
      }
    }

    const forbiddenParents = FORBIDDEN_ANCESTORS[canonical];
    if (forbiddenParents) {
      const hit = ancestors.find((a) => forbiddenParents.has(a));
      if (hit) {
        errors.push({
          path,
          code: 'FORBIDDEN_CHILD',
          severity: 'error',
          message: `"${canonical}" cannot be nested inside "${hit}".`,
          got: canonical,
          suggestion: `Move "${canonical}" outside of "${hit}".`,
        });
      }
    }

    // Clone props shallowly (preserving original child UINode references until visited so cycles are detected)
    const rawProps = isRecord(raw.props) ? raw.props : {};
    const clonedProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawProps)) {
      if ((ARRAY_NODE_SLOTS as readonly string[]).includes(k) && Array.isArray(v)) {
        clonedProps[k] = v;
      } else if ((SINGLE_NODE_SLOTS as readonly string[]).includes(k) && isUINodeLike(v)) {
        clonedProps[k] = v;
      } else if (Array.isArray(v)) {
        clonedProps[k] = v.map((item) => (isRecord(item) ? { ...item } : item));
      } else if (isRecord(v)) {
        clonedProps[k] = { ...v };
      } else {
        clonedProps[k] = v;
      }
    }

    // 1. Kernel-owned field enforcement (author trees cannot set them)
    if (source === 'author') {
      applyKernelOwnedChecks(canonical, clonedProps, path, stripKernelOwned, errors, strippedFields);
    }

    // 2. Contract-driven enum checks (sourced strictly from contracts/imperal-sdk-ui.json#propEnums)
    const propEnums = PROP_ENUMS_MAP[canonical];
    if (propEnums) {
      for (const [spec, allowed] of Object.entries(propEnums)) {
        // Kernel-owned fields are already rejected/stripped for source='author';
        // validate their enum values only for kernel/host trees.
        if (source === 'author' && isKernelOwnedSpec(canonical, spec)) {
          continue;
        }
        const entries = collectValuesAtSpec(clonedProps, spec, `${path}.props`);
        for (const entry of entries) {
          const val = entry.value;
          if (val !== undefined && val !== null && (typeof val !== 'string' || !allowed.includes(val))) {
            const best = suggestCanonicalState(val, allowed);
            const leafName = spec.split('.').pop() ?? spec;
            errors.push({
              path: entry.path,
              code: 'INVALID_ENUM',
              severity: 'error',
              message: `Invalid value for "${canonical}.${spec}".`,
              got: val,
              expected: allowed,
              suggestion: `Replace ${leafName}=${JSON.stringify(val)} with "${best}".`,
            });
          }
        }
      }
    }

    // 3. URL safety checks (https://, mailto:, or single-slash relative Imperal route)
    const urlProps = URL_PROPS[canonical];
    if (urlProps) {
      for (const propName of urlProps) {
        const val = clonedProps[propName];
        if (typeof val === 'string' && !isSafeUrl(val)) {
          errors.push({
            path: `${path}.props.${propName}`,
            code: 'UNSAFE_URL',
            severity: 'error',
            message: `Unsafe URL scheme in "${canonical}.${propName}".`,
            got: val,
            suggestion: 'Use an https://, mailto:, or internal Imperal route starting with a single "/".',
          });
        }
      }
    }

    // 4. Client event namespace & URL safety check for on_* handlers
    for (const [propName, val] of Object.entries(clonedProps)) {
      if (!propName.startsWith('on_') || !isRecord(val)) continue;
      if (typeof val.url === 'string' && !isSafeUrl(val.url)) {
        errors.push({
          path: `${path}.props.${propName}.url`,
          code: 'UNSAFE_URL',
          severity: 'error',
          message: `Unsafe URL scheme in "${canonical}.${propName}.url".`,
          got: val.url,
          suggestion: 'Use an https://, mailto:, or internal Imperal route starting with a single "/".',
        });
      }
      const actionName = val.action;
      if (typeof actionName === 'string' && actionName.trim() && !CLIENT_EVENTS.has(actionName)) {
        if (EVENT_NAMESPACES.some((ns) => actionName.startsWith(ns))) {
          errors.push({
            path: `${path}.props.${propName}.action`,
            code: 'INVALID_ENUM',
            severity: 'error',
            message: `Unknown Part 1 client event "${actionName}" on "${canonical}.${propName}".`,
            got: actionName,
            expected: contract.clientEvents,
            suggestion: `Use a registered client event from contracts/imperal-sdk-ui.json (clientEvents).`,
          });
        } else {
          warnings.push({
            path: `${path}.props.${propName}.action`,
            code: 'INVALID_PROP',
            severity: 'warning',
            message: `Handler "${canonical}.${propName}" uses action "${actionName}" outside Part 1 clientEvents.`,
            got: actionName,
            expected: contract.clientEvents,
            suggestion: `Use a registered client event from contracts/imperal-sdk-ui.json if this is a room control.`,
          });
        }
      }
    }

    const nextAncestors = [...ancestors, canonical];

    // 5. Recurse into single UINode slots
    for (const slot of SINGLE_NODE_SLOTS) {
      if (isUINodeLike(clonedProps[slot])) {
        const child = visit(clonedProps[slot], `${path}.props.${slot}`, depth + 1, nextAncestors);
        if (child) clonedProps[slot] = child;
        else delete clonedProps[slot];
      }
    }

    // 6. Recurse into array UINode slots (props.children, props.actions)
    for (const slot of ARRAY_NODE_SLOTS) {
      const list = clonedProps[slot];
      if (Array.isArray(list)) {
        clonedProps[slot] = list
          .map((ch, idx) => (isUINodeLike(ch) ? visit(ch, `${path}.props.${slot}[${idx}]`, depth + 1, nextAncestors) : ch))
          .filter((ch) => ch !== null);
      }
    }

    // 8. Recurse into tabs[].content / sections[].content / messages[].cards[]
    for (const collectionProp of ['tabs', 'sections'] as const) {
      const items = clonedProps[collectionProp];
      if (!Array.isArray(items)) continue;
      for (let i = 0; i < items.length; i++) {
        const entry = items[i];
        if (!isRecord(entry)) continue;
        if (Array.isArray(entry.children)) {
          entry.children = entry.children
            .map((ch, j) =>
              isUINodeLike(ch)
                ? visit(ch, `${path}.props.${collectionProp}[${i}].children[${j}]`, depth + 1, nextAncestors)
                : ch,
            )
            .filter((ch) => ch !== null);
        }
        if (isUINodeLike(entry.content)) {
          const child = visit(entry.content, `${path}.props.${collectionProp}[${i}].content`, depth + 1, nextAncestors);
          if (child) entry.content = child;
        } else if (Array.isArray(entry.content)) {
          entry.content = entry.content
            .map((ch, j) =>
              isUINodeLike(ch)
                ? visit(ch, `${path}.props.${collectionProp}[${i}].content[${j}]`, depth + 1, nextAncestors)
                : ch,
            )
            .filter((ch) => ch !== null);
        }
      }
    }

    if (canonical === 'messagefeed' && Array.isArray(clonedProps.messages)) {
      for (let i = 0; i < clonedProps.messages.length; i++) {
        const msg = clonedProps.messages[i];
        if (isRecord(msg) && Array.isArray(msg.cards)) {
          msg.cards = msg.cards
            .map((card, j) =>
              isUINodeLike(card) ? visit(card, `${path}.props.messages[${i}].cards[${j}]`, depth + 1, nextAncestors) : card,
            )
            .filter((c) => c !== null);
        }
      }
    }

    // 9. Recurse into top-level node.children if present
    let sanitizedTopChildren: UINode[] | undefined;
    if (Array.isArray(raw.children)) {
      sanitizedTopChildren = raw.children
        .map((ch, idx) => visit(ch, `${path}.children[${idx}]`, depth + 1, nextAncestors))
        .filter((ch): ch is UINode => ch !== null);
    }

    visiting.delete(raw);

    const out: UINode = {
      type: rawType,
      props: clonedProps,
      ...(sanitizedTopChildren ? { children: sanitizedTopChildren } : {}),
    };
    return out;
  }

  const sanitized = visit(tree, '$', 0, []);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    strippedFields,
    sanitized,
    stats,
  };
}

/**
 * Convenience helper: returns a cloned UINode tree with all Part 1
 * `kernelOwnedFields` stripped from author-supplied trees.
 */
export function stripKernelOwnedFields(tree: UINode): {
  node: UINode | null;
  strippedFields: string[];
} {
  const result = validateUITree(tree, { source: 'author', stripKernelOwned: true, allowDeprecated: true });
  return { node: result.sanitized, strippedFields: result.strippedFields };
}
