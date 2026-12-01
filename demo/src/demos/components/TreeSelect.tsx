import { useState } from "react";
import { TreeSelect } from "@breeze-design/react";
import type { TreeSelectNode } from "@breeze-design/react";

const basicTreeData: TreeSelectNode[] = [
  {
    value: "parent 1",
    title: "Parent 1",
    children: [
      {
        value: "parent 1-0",
        title: "Parent 1-0",
        children: [
          { value: "leaf1", title: "Leaf 1" },
          { value: "leaf2", title: "Leaf 2" },
          { value: "leaf3", title: "Leaf 3" },
        ],
      },
      {
        value: "parent 1-1",
        title: "Parent 1-1",
        children: [
          { value: "leaf11", title: "Leaf 1-1" },
        ],
      },
    ],
  },
  {
    value: "parent 2",
    title: "Parent 2",
    children: [
      { value: "leaf4", title: "Leaf 4" },
      { value: "leaf5", title: "Leaf 5", disabled: true },
    ],
  },
];

const checkableTreeData: TreeSelectNode[] = [
  {
    title: "Node1",
    value: "0-0",
    children: [
      { title: "Child Node 1", value: "0-0-0" },
    ],
  },
  {
    title: "Node2",
    value: "0-1",
    children: [
      { title: "Child Node 2", value: "0-1-0" },
      { title: "Child Node 3", value: "0-1-1" },
      { title: "Child Node 4", value: "0-1-2" },
    ],
  },
];

const orgTreeData: TreeSelectNode[] = [
  {
    value: "engineering",
    title: "Engineering",
    children: [
      {
        value: "frontend",
        title: "Frontend",
        children: [
          { value: "alice", title: "Alice" },
          { value: "bob", title: "Bob" },
        ],
      },
      {
        value: "backend",
        title: "Backend",
        children: [
          { value: "charlie", title: "Charlie" },
          { value: "diana", title: "Diana" },
        ],
      },
    ],
  },
  {
    value: "design",
    title: "Design",
    children: [
      { value: "edward", title: "Edward" },
      { value: "fiona", title: "Fiona" },
    ],
  },
];

export default function TreeSelectDemo() {
  const [basic, setBasic] = useState<string | undefined>();
  const [searchable, setSearchable] = useState<string | undefined>();
  const [multi, setMulti] = useState<string[]>([]);
  const [checkable, setCheckable] = useState<string[]>(["0-0-0"]);
  const [checkParent, setCheckParent] = useState<string[]>([]);
  const [lineTree, setLineTree] = useState<string | undefined>();
  const [org, setOrg] = useState<string[]>([]);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>TreeSelect</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Tree-structured dropdown selector.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Single selection with expandable tree nodes.</p>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <TreeSelect
              treeData={basicTreeData}
              value={basic}
              onChange={(v) => setBasic(v as string)}
              placeholder="Please select"
              allowClear
              treeDefaultExpandAll
              style={{ width: "240px" }}
            />
            <TreeSelect
              treeData={basicTreeData}
              defaultValue="leaf1"
              disabled
              style={{ width: "240px" }}
            />
            <TreeSelect
              treeData={basicTreeData}
              loading
              style={{ width: "240px" }}
            />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Searchable</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Type to filter the tree. Matching nodes' ancestors auto-expand.</p>
          <TreeSelect
            treeData={orgTreeData}
            showSearch
            value={searchable}
            onChange={(v) => setSearchable(v as string)}
            placeholder="Search a person…"
            allowClear
            treeDefaultExpandAll
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Multiple</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Click to toggle selection. Selected items show as tags.</p>
          <TreeSelect
            treeData={orgTreeData}
            multiple
            value={multi}
            onChange={(v) => setMulti(v as string[])}
            placeholder="Select people"
            allowClear
            treeDefaultExpandAll
            maxTagCount={3}
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Checkable</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Checkbox with parent-child linkage. Checking a parent checks all children.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <span style={{ fontSize: "12px", color: "var(--breeze-text-3)", display: "block", marginBottom: "4px" }}>showCheckedStrategy: showAll (default)</span>
              <TreeSelect
                treeData={checkableTreeData}
                treeCheckable
                value={checkable}
                onChange={(v) => setCheckable(v as string[])}
                placeholder="Check nodes"
                allowClear
                treeDefaultExpandAll
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <span style={{ fontSize: "12px", color: "var(--breeze-text-3)", display: "block", marginBottom: "4px" }}>showCheckedStrategy: showParent</span>
              <TreeSelect
                treeData={checkableTreeData}
                treeCheckable
                showCheckedStrategy="showParent"
                value={checkParent}
                onChange={(v) => setCheckParent(v as string[])}
                placeholder="Check nodes"
                allowClear
                treeDefaultExpandAll
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Tree lines</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Show connecting lines between tree levels.</p>
          <TreeSelect
            treeData={basicTreeData}
            treeLine
            value={lineTree}
            onChange={(v) => setLineTree(v as string)}
            placeholder="Select with tree lines"
            allowClear
            treeDefaultExpandAll
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Organization picker (checkable + searchable)</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Combined checkable + search with maxTagCount.</p>
          <TreeSelect
            treeData={orgTreeData}
            treeCheckable
            showSearch
            value={org}
            onChange={(v) => setOrg(v as string[])}
            placeholder="Select team members"
            allowClear
            treeDefaultExpandAll
            maxTagCount={2}
            treeLine
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Sizes &amp; appearances</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>All visual props pass through.</p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <TreeSelect treeData={basicTreeData} defaultValue="leaf1" size="small" style={{ width: "160px" }} />
            <TreeSelect treeData={basicTreeData} defaultValue="leaf1" size="medium" style={{ width: "180px" }} />
            <TreeSelect treeData={basicTreeData} defaultValue="leaf1" size="large" style={{ width: "200px" }} />
            <TreeSelect treeData={basicTreeData} defaultValue="leaf1" appearance="outline" style={{ width: "180px" }} />
            <TreeSelect treeData={basicTreeData} defaultValue="leaf1" appearance="underline" style={{ width: "180px" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
