/**
 * Undo for removals: records exactly what a removal changed (removed list items,
 * changed fields) so undo can put back only that, on top of whatever else was
 * edited in the meantime.
 */

type Segment = string | { id: string } | { index: number };
type Path = Segment[];

type UndoOp =
  | { type: "insert"; path: Path; index: number; prevId: string | null; value: unknown }
  | { type: "set"; path: Path; before: unknown; after: unknown };

export type UndoPlan = UndoOp[];

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function idOf(v: unknown): string | null {
  if (!isObject(v)) return null;
  if (typeof v.id === "string") return v.id;
  if (typeof v.key === "string") return v.key;
  return null;
}

function equal(a: unknown, b: unknown) {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

function removedIndices(before: unknown[], after: unknown[]): number[] | null {
  const removed: number[] = [];
  let j = 0;
  for (let i = 0; i < before.length; i++) {
    if (j < after.length && equal(before[i], after[j])) j++;
    else removed.push(i);
  }
  return j === after.length ? removed : null;
}

function diff(before: unknown, after: unknown, path: Path, ops: UndoOp[]) {
  if (equal(before, after)) return;

  if (Array.isArray(before) && Array.isArray(after)) {
    const keyed =
      before.every((v) => idOf(v) !== null) && after.every((v) => idOf(v) !== null);
    if (keyed) {
      const afterById = new Map(after.map((v) => [idOf(v)!, v]));
      before.forEach((item, index) => {
        const id = idOf(item)!;
        if (afterById.has(id)) {
          diff(item, afterById.get(id), [...path, { id }], ops);
        } else {
          ops.push({
            type: "insert",
            path,
            index,
            prevId: index > 0 ? idOf(before[index - 1]) : null,
            value: item,
          });
        }
      });
      return;
    }
    const removed = removedIndices(before, after);
    if (removed && removed.length) {
      removed.forEach((index) =>
        ops.push({ type: "insert", path, index, prevId: null, value: before[index] }),
      );
      return;
    }
  }

  if (isObject(before) && isObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    keys.forEach((key) => diff(before[key], after[key], [...path, key], ops));
    return;
  }

  ops.push({ type: "set", path, before, after });
}

export function planUndo(before: unknown, after: unknown): UndoPlan {
  const ops: UndoOp[] = [];
  diff(before, after, [], ops);
  return ops;
}

function step(node: unknown, segment: Segment): unknown {
  if (typeof segment === "string") return isObject(node) ? node[segment] : undefined;
  if (!Array.isArray(node)) return undefined;
  if ("id" in segment) return node.find((v) => idOf(v) === segment.id);
  return node[segment.index];
}

function resolve(root: unknown, path: Path): unknown {
  return path.reduce<unknown>((node, segment) => step(node, segment), root);
}

export function applyUndo<T>(plan: UndoPlan, current: T): T {
  const next = structuredClone(current) as unknown;

  for (const op of plan) {
    if (op.type !== "set") continue;
    const parent = resolve(next, op.path.slice(0, -1));
    const last = op.path[op.path.length - 1];
    if (!equal(resolve(next, op.path), op.after)) continue;
    if (typeof last === "string" && isObject(parent)) {
      if (op.before === undefined) delete parent[last];
      else parent[last] = op.before;
    } else if (last && typeof last !== "string" && Array.isArray(parent)) {
      const index =
        "id" in last ? parent.findIndex((v) => idOf(v) === last.id) : last.index;
      if (index >= 0) parent[index] = op.before;
    }
  }

  const inserts = plan
    .filter((op): op is Extract<UndoOp, { type: "insert" }> => op.type === "insert")
    .sort((a, b) => a.index - b.index);
  for (const op of inserts) {
    const list = resolve(next, op.path);
    if (!Array.isArray(list)) continue;
    const id = idOf(op.value);
    if (id && list.some((v) => idOf(v) === id)) continue;
    let at = Math.min(op.index, list.length);
    if (id) {
      if (op.prevId === null) at = 0;
      else {
        const prev = list.findIndex((v) => idOf(v) === op.prevId);
        if (prev >= 0) at = prev + 1;
      }
    }
    list.splice(at, 0, structuredClone(op.value));
  }

  return next as T;
}
