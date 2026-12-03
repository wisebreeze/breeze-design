import { useMemo, useState } from "react";
import { Table, Tag, DndProvider, type TableColumn, type TableRow } from "@breeze-design/react";

interface Person extends TableRow {
  id: string;
  name: string;
  age: number;
  city: string;
  role: string;
  salary: number;
  children?: Person[];
}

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
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);
  const [editData, setEditData] = useState<Record<string, any>>({});
  const [dragData, setDragData] = useState<Person[]>(RAW.slice(0, 5));

  const treeData: Person[] = useMemo(() => [
    { id: "t1", name: "Engineering", age: 0, city: "-", role: "Dept", salary: 0, children: [
      { id: "t1-1", name: "Alice", age: 28, city: "Beijing", role: "Engineer", salary: 22000 },
      { id: "t1-2", name: "Carol", age: 25, city: "Beijing", role: "Engineer", salary: 20000 },
    ]},
    { id: "t2", name: "Design", age: 0, city: "-", role: "Dept", salary: 0, children: [
      { id: "t2-1", name: "Bob", age: 34, city: "Shanghai", role: "Designer", salary: 18000 },
    ]},
  ], []);

  const baseColumns: TableColumn<Person>[] = [
    { key: "name", title: "Name", width: 140, fixed: "left", editable: true },
    { key: "age", title: "Age", width: 80, align: "right", sortable: true },
    { key: "city", title: "City", width: 120, filterable: true },
    { key: "role", title: "Role", width: 120, filterable: true,
      render: (v) => <Tag variant="brand">{v as string}</Tag> },
    { key: "salary", title: "Salary", width: 120, align: "right", sortable: true,
      render: (v) => `¥${(v as number).toLocaleString()}` },
    { key: "actions", title: "", width: 80, fixed: "right",
      render: () => <a style={{ color: "var(--breeze-brand)", cursor: "pointer", fontSize: "13px" }}>Edit</a> },
  ];

  const handleSort = (key: string, order: "asc" | "desc" | null) => {
    setSortKey(order ? key : null);
    setSortOrder(order);
  };

  const handleFilter = (key: string, values: string[]) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (values.length === 0) delete next[key];
      else next[key] = values;
      return next;
    });
  };

  const sortedData = useMemo(() => {
    let data = [...RAW];
    Object.entries(filters).forEach(([key, values]) => {
      data = data.filter((row) => values.includes(String((row as any)[key])));
    });
    if (sortKey && sortOrder) {
      data.sort((a: any, b: any) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (typeof av === "number" && typeof bv === "number") {
          return sortOrder === "asc" ? av - bv : bv - av;
        }
        return sortOrder === "asc"
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
    }
    return data;
  }, [filters, sortKey, sortOrder]);

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Table</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Feature-rich data table: selection, sort, filter, tree, fixed header/columns, editable cells, nested, drag, summary, virtual.
        </p>
      </header>

      <Section title="Selection + Sort + Filter + Fixed header/columns" hint="Checkbox multi-select with row highlight. Click column titles to sort. Use the filter dropdown on City / Role. Header and first/last columns are sticky.">
        <Table<Person>
          data={sortedData}
          columns={baseColumns}
          rowKey="id"
          selection={{ mode: "multiple", selectedKeys, onChange: setSelectedKeys }}
          sort={{ key: sortKey, order: sortOrder, onSort: handleSort }}
          filters={filters}
          onFilter={handleFilter}
          stickyHeader
          bordered
          style={{ height: "320px" }}
          summary={(data) => (
            <tr>
              <td colSpan={4} style={{ textAlign: "right", fontWeight: 600 }}>Total:</td>
              <td style={{ textAlign: "right", fontWeight: 600 }}>
                ¥{data.reduce((s, r) => s + r.salary, 0).toLocaleString()}
              </td>
              <td />
            </tr>
          )}
        />
        <div style={{ marginTop: "12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          Selected: {selectedKeys.length ? selectedKeys.join(", ") : "none"}
        </div>
      </Section>

      <Section title="Tree data" hint="Rows with children render an expand toggle. Click to expand/collapse.">
        <Table<Person>
          data={treeData}
          columns={baseColumns.filter((c) => c.key !== "actions")}
          rowKey="id"
          tree={{ expandedKeys, onExpand: setExpandedKeys }}
          bordered
        />
      </Section>

      <Section title="Editable cells" hint="Double-click a Name cell to edit. Enter commits, Escape cancels.">
        <Table<Person>
          data={RAW.slice(0, 4)}
          columns={baseColumns.slice(0, 4)}
          rowKey="id"
          bordered
          onCellChange={(rowKey, colKey, value) => {
            setEditData((prev) => ({ ...prev, [`${rowKey}.${colKey}`]: value }));
          }}
        />
        {Object.keys(editData).length > 0 && (
          <div style={{ marginTop: "12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Edits: {JSON.stringify(editData)}
          </div>
        )}
      </Section>

      <Section title="Nested table" hint="Click the expand icon to reveal a sub-table.">
        <Table<Person>
          data={RAW.slice(0, 3)}
          columns={baseColumns.slice(0, 5)}
          rowKey="id"
          expandable={{
            expandedKeys,
            onExpand: setExpandedKeys,
            render: (row) => (
              <Table<Person>
                data={RAW.filter((r) => r.city === row.city && r.id !== row.id)}
                columns={baseColumns.slice(0, 4)}
                rowKey="id"
                bordered
              />
            ),
          }}
          bordered
        />
      </Section>

      <Section title="Drag to reorder (DndProvider)" hint="Wrapped in <DndProvider> — shared ghost, auto-scroll, and cross-table drag support.">
        <DndProvider>
          <Table<Person>
            data={dragData}
            columns={baseColumns.slice(0, 4)}
            rowKey="id"
            draggable
            onDragOrderChange={(reordered) => setDragData(reordered)}
            bordered
          />
        </DndProvider>
      </Section>

      <Section title="Drag to reorder (standalone)" hint="No DndProvider — falls back to self-contained HTML5 drag-and-drop.">
        <Table<Person>
          data={RAW.slice(0, 5)}
          columns={baseColumns.slice(0, 4)}
          rowKey="id"
          draggable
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
          rowKey="id"
          virtual
          style={{ height: "360px" }}
          bordered
        />
      </Section>
    </div>
  );
}
