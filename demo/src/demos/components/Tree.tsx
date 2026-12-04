import { useState } from "react";
import { Tree, type TreeNode } from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

const baseData: TreeNode[] = [
  {
    key: "1",
    title: "src",
    children: [
      {
        key: "1-1",
        title: "components",
        children: [
          { key: "1-1-1", title: "Button.tsx", isLeaf: true },
          { key: "1-1-2", title: "Input.tsx", isLeaf: true },
          { key: "1-1-3", title: "Tree.tsx", isLeaf: true },
        ],
      },
      {
        key: "1-2",
        title: "utils",
        children: [
          { key: "1-2-1", title: "date.ts", isLeaf: true },
          { key: "1-2-2", title: "color.ts", isLeaf: true },
        ],
      },
      { key: "1-3", title: "index.ts", isLeaf: true },
    ],
  },
  {
    key: "2",
    title: "docs",
    children: [
      { key: "2-1", title: "guide.md", isLeaf: true },
      { key: "2-2", title: "api.md", isLeaf: true },
    ],
  },
  { key: "3", title: "package.json", isLeaf: true },
];

export default function TreeDemo() {
  const [data, setData] = useState<TreeNode[]>(baseData);
  const [checked, setChecked] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>(["1"]);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Tree</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Checkable, selectable, draggable, async, searchable, with guide lines and custom icons.
        </p>
      </header>

      <Section title="Checkable + selectable + lines" hint="Parent↔child linkage; click the row to select.">
        <div style={{ maxWidth: "360px" }}>
          <Tree
            treeData={baseData}
            checkable
            treeLine
            defaultExpandAll
            checkedKeys={checked}
            onCheck={(keys) => setChecked(keys)}
            selectedKeys={selected}
            onSelect={(keys) => setSelected(keys)}
          />
        </div>
        <div style={{ marginTop: "12px", fontSize: "12px", color: "var(--breeze-text-3)" }}>
          Checked: {checked.join(", ") || "—"} · Selected: {selected.join(", ") || "—"}
        </div>
      </Section>

      <Section title="Drag & drop" hint="Drag a node onto another: top 25% = before, bottom 25% = after, middle = inside.">
        <div style={{ maxWidth: "360px" }}>
          <Tree
            treeData={data}
            draggable
            defaultExpandAll
            treeLine
            onDrop={({ dragNode, node, dropPosition }) => {
              // Rebuild the tree: remove dragNode from its old spot, insert at target.
              let next = data;
              // Deep clone to avoid mutating state.
              next = JSON.parse(JSON.stringify(next));
              const removed = removeByKey(next, dragNode.key);
              next = removed.tree;
              const dragClone = removed.node;
              if (!dragClone) return;
              next = insertByKey(next, dragClone, node.key, dropPosition);
              setData(next);
            }}
          />
        </div>
      </Section>

      <Section title="Searchable" hint="Type to filter; matching ancestors auto-expand.">
        <div style={{ maxWidth: "360px" }}>
          <Tree treeData={baseData} showSearch defaultExpandAll treeLine />
        </div>
      </Section>

      <Section title="Async loading" hint="Click the arrow on a lazy node to trigger loadData.">
        <div style={{ maxWidth: "360px" }}>
          <AsyncTree />
        </div>
      </Section>

      <Section title="Custom icons + disabled" hint="iconRender per node; disabled nodes are greyed.">
        <div style={{ maxWidth: "360px" }}>
          <Tree
            treeData={[
              { key: "a", title: "Folder A", children: [{ key: "a-1", title: "file.txt", isLeaf: true }] },
              { key: "b", title: "Folder B (disabled)", disabled: true, children: [{ key: "b-1", title: "secret.txt", isLeaf: true }] },
              { key: "c", title: "Folder C", disableCheckbox: true, children: [{ key: "c-1", title: "no-check.txt", isLeaf: true }] },
            ]}
            checkable
            defaultExpandAll
            treeLine
            iconRender={(n) => <span style={{ fontSize: "12px" }}>{n.children ? "📁" : "📄"}</span>}
          />
        </div>
      </Section>
    </div>
  );
}

// ── DnD helpers (demo-local) ──────────────────────────────────────────

/** Async-loading tree, three levels deep. Every node at depth 0–1 is a
 *  branch (isLeaf=false) whose children are fetched on first expand, so the
 *  tree keeps growing level by level as the user drills in. */
function AsyncTree() {
  const [data, setData] = useState<TreeNode[]>([
    { key: "root", title: "Remote root", isLeaf: false },
    { key: "static", title: "Static leaf", isLeaf: true },
  ]);

  return (
    <Tree
      treeData={data}
      loadData={async (node) => {
        await new Promise((r) => setTimeout(r, 500));
        // Depth of the expanded node; its children sit one level deeper, so
        // nodes at depth 3 are the last level and render as leaves.
        const depth = node.key.split("-").length;
        const children: TreeNode[] = ["A", "B"].map((suffix) => ({
          key: `${node.key}-${suffix.toLowerCase()}`,
          // Plain listing-style titles, not a path echo: "Level 2 · A".
          title: `Level ${depth + 1} · ${suffix}`,
          isLeaf: depth >= 3,
        }));
        // Patch the node in the state tree so the re-render picks up the
        // new children. The Tree component also mutates the node object
        // directly, but without a state update React won't re-render.
        setData((prev) => patchChildren(prev, node.key, children));
        return children;
      }}
    />
  );
}

/** Return a shallow-cloned tree where the node with `key` has `children`
 *  set to the provided array. */
function patchChildren(tree: TreeNode[], key: string, children: TreeNode[]): TreeNode[] {
  return tree.map((n) => {
    if (n.key === key) return { ...n, children };
    if (n.children) return { ...n, children: patchChildren(n.children, key, children) };
    return n;
  });
}

function removeByKey(tree: TreeNode[], key: string): { tree: TreeNode[]; node: TreeNode | null } {
  let found: TreeNode | null = null;
  function walk(nodes: TreeNode[]): TreeNode[] {
    const result: TreeNode[] = [];
    for (const n of nodes) {
      if (n.key === key) { found = n; continue; }
      const clone = { ...n };
      if (n.children) clone.children = walk(n.children);
      result.push(clone);
    }
    return result;
  }
  return { tree: walk(tree), node: found };
}

function insertByKey(tree: TreeNode[], drag: TreeNode, targetKey: string, pos: "inside" | "before" | "after"): TreeNode[] {
  function walk(nodes: TreeNode[]): TreeNode[] {
    const result: TreeNode[] = [];
    for (const n of nodes) {
      if (pos === "before" && n.key === targetKey) result.push(drag);
      const clone = { ...n };
      if (n.children) clone.children = walk(n.children);
      if (n.key === targetKey) {
        if (pos === "inside") clone.children = [...(clone.children ?? []), drag];
        else if (pos === "after") { result.push(clone); result.push(drag); continue; }
      }
      result.push(clone);
    }
    return result;
  }
  return walk(tree);
}
