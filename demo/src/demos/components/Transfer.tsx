import { useState } from "react";
import { Transfer } from "@breeze-design/react";
import type { TransferItem, TransferProps } from "@breeze-design/react";

interface RecordType extends TransferItem {
  title: string;
  description: string;
}

const mockData: RecordType[] = Array.from({ length: 20 }).map((_, i) => ({
  key: i.toString(),
  title: `Content ${i + 1}`,
  description: `Description of content ${i + 1}`,
  disabled: i % 4 === 0,
}));

const initialTargetKeys = mockData
  .filter((item) => Number(item.key) > 10)
  .map((item) => item.key) as string[];

export default function TransferDemo() {
  const [targetKeys, setTargetKeys] = useState<string[]>(initialTargetKeys);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const handleChange: TransferProps["onChange"] = (nextTargetKeys, direction, moveKeys) => {
    console.log("targetKeys:", nextTargetKeys, "direction:", direction, "moveKeys:", moveKeys);
    setTargetKeys(nextTargetKeys as string[]);
  };

  const handleSelectChange: TransferProps["onSelectChange"] = (sourceSelectedKeys, targetSelectedKeys) => {
    console.log("source:", sourceSelectedKeys, "target:", targetSelectedKeys);
    setSelectedKeys([...sourceSelectedKeys, ...targetSelectedKeys] as string[]);
  };

  const handleSearch: TransferProps["onSearch"] = (dir, value) => {
    console.log("search:", dir, value);
  };

  const filterOption: TransferProps["filterOption"] = (inputValue, item) => {
    const record = item as RecordType;
    return record.description.toLowerCase().includes(inputValue.toLowerCase());
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Transfer</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Dual-list transfer with search, select-all, and one-way mode.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "40px" }}>
        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Select items on the left and move them to the right.</p>
          <Transfer
            dataSource={mockData}
            titles={["Source", "Target"]}
            targetKeys={targetKeys}
            selectedKeys={selectedKeys}
            onChange={handleChange}
            onSelectChange={handleSelectChange}
            render={(item) => (item as RecordType).title}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Searchable</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Filter items by description with showSearch + filterOption.</p>
          <Transfer
            dataSource={mockData}
            showSearch
            filterOption={filterOption}
            targetKeys={targetKeys}
            onChange={handleChange}
            onSearch={handleSearch}
            render={(item) => (item as RecordType).title}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>One-way</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Items can only move left → right; the right list is read-only.</p>
          <Transfer
            dataSource={mockData}
            oneWay
            targetKeys={targetKeys}
            onChange={handleChange}
            render={(item) => (item as RecordType).title}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Disabled</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>The entire component is disabled.</p>
          <Transfer
            dataSource={mockData}
            disabled
            targetKeys={targetKeys}
            render={(item) => (item as RecordType).title}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Custom render &amp; footer</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Custom item rendering and per-list footer.</p>
          <Transfer
            dataSource={mockData}
            targetKeys={targetKeys}
            onChange={handleChange}
            render={(item) => `${(item as RecordType).title} — ${(item as RecordType).description}`}
            footer={(props, info) => (
              <div style={{ padding: "8px 12px", fontSize: "12px", color: "var(--breeze-text-3)", borderTop: "1px solid var(--breeze-stroke)" }}>
                {info?.direction === "left" ? "Source footer" : "Target footer"} — {props.filteredItems.length} items
              </div>
            )}
            listStyle={{ width: "280px", height: "320px" }}
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Custom titles &amp; operations</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Customise the two list titles and the button labels.</p>
          <Transfer
            dataSource={mockData}
            titles={["Available", "Selected"]}
            operations={["Add →", "← Remove"]}
            targetKeys={targetKeys}
            onChange={handleChange}
            render={(item) => (item as RecordType).title}
          />
        </div>
      </section>
    </div>
  );
}
