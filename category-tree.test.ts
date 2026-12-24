import { expect, test } from "vitest";
import {
  ancestorsOf,
  categoryPath,
  descendantIds,
  flattenCategoryTree,
} from "./category-tree";

const sample = [
  { id: "c1", name: "کت", parentId: null },
  { id: "c2", name: "چرمی", parentId: "c1" },
  { id: "c3", name: "غیر چرمی", parentId: "c1" },
  { id: "c4", name: "گاوی", parentId: "c2" },
  { id: "c5", name: "گوسفندی", parentId: "c2" },
  { id: "c6", name: "طبیعی دست‌دوز", parentId: "c4" },
];

test("builds full ancestor chain and path across arbitrary depth", () => {
  expect(ancestorsOf(sample, "c6").map((x) => x.name)).toEqual([
    "کت",
    "چرمی",
    "گاوی",
    "طبیعی دست‌دوز",
  ]);
  expect(categoryPath(sample, "c6")).toBe("کت › چرمی › گاوی › طبیعی دست‌دوز");
});

test("collects all nested descendant IDs cleanly", () => {
  expect(Array.from(descendantIds(sample, "c1")).sort()).toEqual([
    "c1",
    "c2",
    "c3",
    "c4",
    "c5",
    "c6",
  ]);
  expect(Array.from(descendantIds(sample, "c2")).sort()).toEqual([
    "c2",
    "c4",
    "c5",
    "c6",
  ]);
});

test("flattens nested tree in depth-first hierarchical order", () => {
  const flat = flattenCategoryTree(sample);
  expect(flat.map((x) => [x.depth, x.path])).toEqual([
    [0, "کت"],
    [1, "کت › چرمی"],
    [2, "کت › چرمی › گاوی"],
    [3, "کت › چرمی › گاوی › طبیعی دست‌دوز"],
    [2, "کت › چرمی › گوسفندی"],
    [1, "کت › غیر چرمی"],
  ]);
});
