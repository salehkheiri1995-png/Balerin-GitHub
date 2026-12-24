export type CategoryNode = {
  id: string;
  name: string;
  parentId: string | null;
};

export function ancestorsOf<T extends CategoryNode>(
  categories: T[],
  id?: string | null,
): T[] {
  if (!id) return [];
  const byId = new Map(categories.map((c) => [c.id, c]));
  const chain: T[] = [];
  const seen = new Set<string>();
  let cur = byId.get(id);
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    chain.unshift(cur);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return chain;
}

export function categoryPath(
  categories: CategoryNode[],
  id?: string | null,
  sep = " › ",
): string {
  return ancestorsOf(categories, id)
    .map((c) => c.name)
    .join(sep);
}

export function descendantIds(
  categories: CategoryNode[],
  rootId: string,
): Set<string> {
  const byParent = new Map<string, string[]>();
  for (const c of categories) {
    if (!c.parentId) continue;
    const list = byParent.get(c.parentId) || [];
    list.push(c.id);
    byParent.set(c.parentId, list);
  }
  const result = new Set<string>();
  const stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    if (result.has(id)) continue;
    result.add(id);
    for (const child of byParent.get(id) || []) stack.push(child);
  }
  return result;
}

export type FlatCategory<T extends CategoryNode> = T & {
  depth: number;
  path: string;
  hasChildren: boolean;
};

export function flattenCategoryTree<T extends CategoryNode>(
  categories: T[],
): FlatCategory<T>[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const byParent = new Map<string | null, T[]>();
  for (const c of categories) {
    const key = c.parentId && byId.has(c.parentId) ? c.parentId : null;
    const list = byParent.get(key) || [];
    list.push(c);
    byParent.set(key, list);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  }
  const out: FlatCategory<T>[] = [];
  const seen = new Set<string>();
  function visit(parentId: string | null, depth: number, prefix: string[]) {
    for (const c of byParent.get(parentId) || []) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      const nextPath = [...prefix, c.name];
      const kids = byParent.get(c.id) || [];
      out.push({
        ...c,
        depth,
        path: nextPath.join(" › "),
        hasChildren: kids.length > 0,
      });
      visit(c.id, depth + 1, nextPath);
    }
  }
  visit(null, 0, []);
  return out;
}
