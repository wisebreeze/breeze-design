import { useMemo, useState } from "react";
import { Table, Tag, DndProvider, Input, Button, Checkbox, type TableColumn, type TableRow } from "@breeze-design/react";

interface Person extends TableRow<Person> {
  id: string;
  name: string;
  age: number;
  city: string;
  role: string;
  salary: number;
  department?: string;
  email?: string;
  phone?: string;
  joinDate?: string;
  status?: "active" | "leave" | "offboard";
  children?: Person[];
  /** Merged-cell spans for the merge demo (see the "Merged cells" section). */
  rowSpan?: Record<string, number>;
  colSpan?: Record<string, number>;
}

const MERGED: Person[] = [
  // Name spans two rows; City is absorbed by Role's two-column span.
  { id: "m1", name: "North office", age: 28, city: "Beijing", role: "Beijing / Shanghai", salary: 22000, rowSpan: { name: 2 }, colSpan: { role: 2 } },
  { id: "m2", name: "", age: 34, city: "", role: "", salary: 18000 },
  { id: "m3", name: "Carol", age: 25, city: "Shanghai", role: "South", salary: 20000 },
  { id: "m4", name: "Dave", age: 41, city: "Shenzhen", role: "South", salary: 35000 },
];

const RAW: Person[] = [
  { id: "1", name: "Alice", age: 28, city: "Beijing", role: "Engineer", salary: 22000 },
  { id: "2", name: "Bob", age: 34, city: "Shanghai", role: "Designer", salary: 18000 },
  { id: "3", name: "Carol", age: 25, city: "Beijing", role: "Engineer", salary: 20000 },
  { id: "4", name: "Dave", age: 41, city: "Shenzhen", role: "Manager", salary: 35000 },
  { id: "5", name: "Eve", age: 30, city: "Shanghai", role: "Engineer", salary: 24000 },
  { id: "6", name: "Frank", age: 22, city: "Shenzhen", role: "Intern", salary: 6000 },
  { id: "7", name: "Grace", age: 37, city: "Beijing", role: "Manager", salary: 32000 },
  { id: "8", name: "Heidi", age: 29, city: "Shanghai", role: "Designer", salary: 19000 },
];

// 30-row dataset with the extra fields so the fixed-header / fixed-column
// demo has enough rows to scroll vertically and enough columns to scroll
// horizontally at the demo page's max-width.
const FIRST = ["Alice", "Bob", "Carol", "Dave", "Eve", "Frank", "Grace", "Heidi", "Ivan", "Judy"];
const LAST = ["Chen", "Wang", "Liu", "Zhang", "Li", "Sun", "Zhao", "Wu", "Xu", "Ma"];
const CITIES = ["Beijing", "Shanghai", "Shenzhen", "Hangzhou", "Guangzhou"];
const ROLES = ["Engineer", "Designer", "Manager", "Intern", "Lead"];
const DEPTS = ["Frontend", "Backend", "Design", "QA", "Ops"];
const STATUSES: Person["status"][] = ["active", "leave", "offboard"];

const LONG: Person[] = Array.from({ length: 30 }, (_, i) => {
  const first = FIRST[i % FIRST.length];
  const last = LAST[(i * 3) % LAST.length];
  return {
    id: `L${i + 1}`,
    name: `${first} ${last}`,
    age: 22 + (i * 7) % 25,
    city: CITIES[i % CITIES.length],
    role: ROLES[i % ROLES.length],
    salary: 8000 + (i % 30) * 1200,
    department: DEPTS[i % DEPTS.length],
    email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
    phone: `138${String(10000000 + i * 11111).slice(0, 8)}`,
    joinDate: `20${20 + (i % 6)}-${String((i % 12) + 1).padStart(2, "0")}-15`,
    status: STATUSES[i % STATUSES.length],
  };
});

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600, color: "var(--breeze-text)" }}>{title}</h2>
      {hint && <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>{hint}</p>}
      {children}
    </section>
  );
}

export default function TableDemo() {
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([]);
  const [sort, setSort] = useState<{ key: string; order: "asc" | "desc" | null }>({ key: "", order: null });
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [expandedKeys, setExpandedKeys] = useState<Array<string | number>>([]);
  const [dragData, setDragData] = useState<Person[]>(RAW.slice(0, 5));
  const [size, setSize] = useState<"small" | "medium" | "large">("medium");

  const treeData: Person[] = useMemo(() => [
    { id: "t1", name: "Engineering", age: 0, city: "-", role: "Dept", salary: 0, children: [
      { id: "t1-1", name: "Alice", age: 28, city: "Beijing", role: "Engineer", salary: 22000 },
      { id: "t1-2", name: "Carol", age: 25, city: "Beijing", role: "Engineer", salary: 20000 },
    ]},
    { id: "t2", name: "Design", age: 0, city: "-", role: "Dept", salary: 0, children: [
      { id: "t2-1", name: "Bob", age: 34, city: "Shanghai", role: "Designer", salary: 18000 },
    ]},
  ], []);

  const cityOptions = useMemo(() => {
    const set = new Set(RAW.map((r) => r.city));
    return Array.from(set).map((v) => ({ value: v, label: v }));
  }, []);
  const roleOptions = useMemo(() => {
    const set = new Set(RAW.map((r) => r.role));
    return Array.from(set).map((v) => ({ value: v, label: v }));
  }, []);

  const baseColumns: TableColumn<Person>[] = [
    { key: "name", title: "Name", width: 140, fixed: "left", editable: true },
    { key: "age", title: "Age", width: 80, align: "right", sorter: (a, b) => a.age - b.age },
    { key: "city", title: "City", width: 120, filters: cityOptions, filterSearch: true },
    { key: "role", title: "Role", width: 120, filters: roleOptions,
      render: (v) => <Tag variant="brand">{v as string}</Tag> },
    { key: "salary", title: "Salary", width: 120, align: "right", sorter: (a, b) => a.salary - b.salary,
      render: (v) => `¥${(v as number).toLocaleString()}` },
    { key: "actions", title: "", width: 80, fixed: "right",
      render: () => <a style={{ color: "var(--breeze-brand)", cursor: "pointer", fontSize: "13px" }}>Edit</a> },
  ];

  // Wider column set for the fixed-header / fixed-column demo: enough columns
  // to force horizontal scrolling at the demo page width, with name pinned
  // left and actions pinned right so both sticky edges are visible while
  // scrolling in either direction.
  const wideColumns: TableColumn<Person>[] = [
    { key: "name", title: "Name", width: 140, fixed: "left", editable: true },
    { key: "age", title: "Age", width: 80, align: "right", sorter: (a, b) => a.age - b.age },
    { key: "city", title: "City", width: 120, filters: cityOptions, filterSearch: true },
    { key: "role", title: "Role", width: 120, filters: roleOptions,
      render: (v) => <Tag variant="brand">{v as string}</Tag> },
    { key: "department", title: "Department", width: 120 },
    { key: "email", title: "Email", width: 220 },
    { key: "phone", title: "Phone", width: 140 },
    { key: "joinDate", title: "Join Date", width: 120 },
    { key: "status", title: "Status", width: 100,
      render: (v) => {
        const s = v as Person["status"];
        const variant = s === "active" ? "success" : s === "leave" ? "warning" : "neutral";
        return <Tag variant={variant}>{s}</Tag>;
      } },
    { key: "salary", title: "Salary", width: 120, align: "right", sorter: (a, b) => a.salary - b.salary,
      render: (v) => `¥${(v as number).toLocaleString()}` },
    { key: "actions", title: "", width: 80, fixed: "right",
      render: () => <a style={{ color: "var(--breeze-brand)", cursor: "pointer", fontSize: "13px" }}>Edit</a> },
  ];

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Table</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Feature-rich data table: size, selection, sort, filter, tree, fixed header/columns, editable, nested, drag, summary, virtual.
        </p>
      </header>

      <Section title="Size + Selection + Sort + Filter + Fixed header/columns" hint="30 rows × 11 columns so both axes scroll. Name is pinned left, Edit pinned right; the header sticks while scrolling vertically. Checkbox multi-select with row highlight. Click titles to sort; use the filter dropdown on City (search) / Role.">
        <div style={{ marginBottom: "12px", display: "flex", gap: "8px", alignItems: "center" }}>
          <span style={{ fontSize: "13px", color: "var(--breeze-text-2)" }}>Size:</span>
          {(["small", "medium", "large"] as const).map((s) => (
            <Button key={s} size="sm" variant={size === s ? "primary" : "default"} onClick={() => setSize(s)}>
              {s}
            </Button>
          ))}
        </div>
        <Table<Person>
          data={LONG}
          columns={wideColumns}
          rowKey={(r) => r.id}
          size={size}
          stickyHeader
          height={420}
          selection="checkbox"
          selectedKeys={selectedKeys}
          onSelectionChange={setSelectedKeys}
          sort={sort}
          onSortChange={setSort}
          filters={filters}
          onFiltersChange={setFilters}
          bordered
        />
      </Section>

      <Section title="Custom filter dropdown" hint="The Role column uses a fully custom filter dropdown (Input + Checkbox list + Reset/OK buttons).">
        <Table<Person>
          data={RAW}
          columns={[
            { key: "name", title: "Name", width: 140 },
            { key: "role", title: "Role", width: 160,
              filters: roleOptions,
              filterDropdown: ({ selected, setSelected, confirm, clear, close }) => (
                <div style={{ minWidth: "180px" }}>
                  <div style={{ marginBottom: "8px" }}>
                    <Input size="small" placeholder="自定义搜索..." style={{ width: "100%" }} clearable
                      onChange={() => {}} />
                  </div>
                  <div style={{ maxHeight: "120px", overflowY: "auto" }}>
                    {roleOptions.map((o) => (
                      <label key={o.value} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "4px 0" }}>
                        <Checkbox size="sm" checked={selected.includes(o.value)}
                          onChange={(e) => {
                            setSelected(e.target.checked ? [...selected, o.value] : selected.filter((v) => v !== o.value));
                          }} />
                        <span>{o.label}</span>
                      </label>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px", paddingTop: "8px", borderTop: "1px solid var(--breeze-stroke)" }}>
                    <Button size="sm" variant="default" style={{ flex: 1 }} onClick={clear}>重置</Button>
                    <Button size="sm" variant="primary" style={{ flex: 1 }} onClick={confirm}>确定</Button>
                  </div>
                  <div style={{ textAlign: "right", marginTop: "4px" }}>
                    <Button size="sm" variant="text" onClick={close}>关闭</Button>
                  </div>
                </div>
              ),
            },
            { key: "city", title: "City", width: 120 },
          ]}
          rowKey={(r) => r.id}
          bordered
        />
      </Section>

      <Section title="Tree data" hint="Rows with children render an expand toggle. Click to expand/collapse.">
        <Table<Person>
          data={treeData}
          columns={baseColumns.slice(0, 5)}
          rowKey={(r) => r.id}
          expandedKeys={expandedKeys}
          onExpandedChange={setExpandedKeys}
          defaultExpandAll
          bordered
        />
      </Section>

      <Section title="Size presets" hint="small / medium (default) / large — adjusts cell padding and font size.">
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Table<Person> data={RAW.slice(0, 3)} columns={baseColumns.slice(0, 4)} rowKey={(r) => r.id} size="small" bordered />
          <Table<Person> data={RAW.slice(0, 3)} columns={baseColumns.slice(0, 4)} rowKey={(r) => r.id} size="medium" bordered />
          <Table<Person> data={RAW.slice(0, 3)} columns={baseColumns.slice(0, 4)} rowKey={(r) => r.id} size="large" bordered />
        </div>
      </Section>

      <Section title="Grouped headers + fixed columns" hint="Multi-level headers with name pinned left and Edit pinned right. 30 rows + extra columns so both axes scroll; the grouped header sticks while scrolling vertically.">
        <Table<Person>
          data={LONG}
          columns={[
            { key: "name", title: "Name", width: 120, fixed: "left" },
            { key: "info", title: "Personal Info", children: [
              { key: "age", title: "Age", width: 80, align: "right", sorter: (a, b) => a.age - b.age },
              { key: "city", title: "City", width: 100 },
              { key: "email", title: "Email", width: 200 },
              { key: "phone", title: "Phone", width: 140 },
            ]},
            { key: "job", title: "Job", children: [
              { key: "department", title: "Dept", width: 100 },
              { key: "role", title: "Role", width: 100 },
              { key: "joinDate", title: "Joined", width: 120 },
              { key: "salary", title: "Salary", width: 100, align: "right", sorter: (a, b) => a.salary - b.salary,
                render: (v) => `¥${(v as number).toLocaleString()}` },
            ]},
            { key: "actions", title: "", width: 80, fixed: "right",
              render: () => <a style={{ color: "var(--breeze-brand)", cursor: "pointer", fontSize: "13px" }}>Edit</a> },
          ]}
          rowKey={(r) => r.id}
          stickyHeader
          height={380}
          bordered
        />
      </Section>

      <Section title="Editable cells" hint="Double-click a Name cell to edit. Enter or blur commits; Escape cancels.">
        <Table<Person>
          data={RAW.slice(0, 4)}
          columns={[
            { key: "name", title: "Name", width: 160, editable: true },
            { key: "age", title: "Age", width: 100 },
            { key: "city", title: "City", width: 120 },
          ]}
          rowKey={(r) => r.id}
          bordered
        />
      </Section>

      <Section title="Nested table" hint="Click the expand icon to reveal a nested table filtered by the same city.">
        <Table<Person>
          data={RAW.slice(0, 4)}
          columns={baseColumns.slice(0, 4)}
          rowKey={(r) => r.id}
          expandedKeys={expandedKeys}
          onExpandedChange={setExpandedKeys}
          expandable={(row) => (
            <Table<Person>
              data={RAW.filter((r) => r.city === row.city && r.id !== row.id)}
              columns={baseColumns.slice(0, 4)}
              rowKey={(r) => r.id}
              bordered
            />
          )}
          bordered
        />
      </Section>

      <Section title="Drag to reorder (DndProvider)" hint="Wrapped in <DndProvider> — shared ghost, auto-scroll, and cross-table drag support.">
        <DndProvider>
          <Table<Person>
            data={dragData}
            columns={baseColumns.slice(0, 4)}
            rowKey={(r) => r.id}
            draggable
            onDragOrderChange={(reordered) => setDragData(reordered)}
            bordered
          />
        </DndProvider>
      </Section>

      <Section title="Merged cells" hint="Set rowSpan / colSpan per row: Name spans 2 rows; Role spans 2 columns (absorbing City) on the first row.">
        <Table<Person>
          data={MERGED}
          columns={baseColumns.slice(0, 5)}
          rowKey={(r) => r.id}
          bordered
        />
      </Section>

      <Section title="Summary footer" hint="A pinned summary row below the body.">
        <Table<Person>
          data={RAW}
          columns={baseColumns.slice(0, 5)}
          rowKey={(r) => r.id}
          summary={(data) => `共 ${data.length} 人 · 合计 ¥${data.reduce((s, r) => s + r.salary, 0).toLocaleString()}`}
          stickyFooter
          bordered
        />
      </Section>

      <Section title="Virtual scroll (1000 rows)" hint="Only visible rows are rendered. Scroll to see smooth performance.">
        <Table<Person>
          data={Array.from({ length: 1000 }, (_, i) => ({
            id: String(i),
            name: `User ${i + 1}`,
            age: 20 + (i % 40),
            city: ["Beijing", "Shanghai", "Shenzhen"][i % 3],
            role: ["Engineer", "Designer", "Manager"][i % 3],
            salary: 10000 + (i % 30) * 1000,
          }))}
          columns={baseColumns.slice(0, 5)}
          rowKey={(r) => r.id}
          virtual
          height={360}
          bordered
        />
      </Section>
    </div>
  );
}
