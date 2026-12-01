import { useState } from "react";
import { Select } from "@breeze-design/react";
import type { SelectOption, SelectProps } from "@breeze-design/react";

const people: SelectOption[] = [
  { value: "jack", label: "Jack" },
  { value: "lucy", label: "Lucy" },
  { value: "tom", label: "Tom", disabled: true },
  { value: "yiminghe", label: "Yiminghe" },
  { value: "disabled", label: "Disabled", disabled: true },
];

const colors: SelectOption[] = [
  { value: "red", label: "Red" },
  { value: "orange", label: "Orange" },
  { value: "yellow", label: "Yellow" },
  { value: "green", label: "Green" },
  { value: "cyan", label: "Cyan" },
  { value: "blue", label: "Blue" },
  { value: "purple", label: "Purple" },
  { value: "pink", label: "Pink" },
];

const alphaOptions: SelectOption[] = [];
for (let i = 10; i < 36; i++) {
  const v = i.toString(36) + i;
  alphaOptions.push({ value: v, label: v });
}

const groups: SelectProps["optionGroups"] = [
  {
    label: "Fruits",
    options: [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
      { value: "cherry", label: "Cherry" },
    ],
  },
  {
    label: "Vegetables",
    options: [
      { value: "carrot", label: "Carrot" },
      { value: "potato", label: "Potato" },
      { value: "tomato", label: "Tomato" },
    ],
  },
];

export default function SelectDemo() {
  const [basic, setBasic] = useState<string | undefined>("lucy");
  const [search, setSearch] = useState<string | undefined>();
  const [multi, setMulti] = useState<string[]>(["a10", "c12"]);
  const [tags, setTags] = useState<string[]>(["react", "typescript"]);
  const [grouped, setGrouped] = useState<string | undefined>();
  const [clearable, setClearable] = useState<string | undefined>("green");

  const onChange = (v: string | string[]) => console.log("change", v);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Select</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Dropdown selector with single, multiple, tags, search, and grouping.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Single selection with default value.</p>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <Select options={people} value={basic} onChange={(v) => { setBasic(v as string); onChange(v); }} style={{ width: "180px" }} />
            <Select options={people} defaultValue="lucy" disabled style={{ width: "180px" }} />
            <Select options={people} defaultValue="lucy" loading style={{ width: "180px" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>With search &amp; clear</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Type to filter options. allowClear shows a × button.</p>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <Select options={people} value={search} onChange={(v) => setSearch(v as string)} showSearch allowClear placeholder="Select a person" style={{ width: "200px" }} />
            <Select options={colors} value={clearable} onChange={(v) => setClearable(v as string)} allowClear placeholder="Pick a color" style={{ width: "200px" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Multiple</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Select multiple values. Tags stay inside the trigger. maxTagCount limits visible tags.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <Select mode="multiple" options={alphaOptions} value={multi} onChange={(v) => setMulti(v as string[])} placeholder="Please select" style={{ width: "100%" }} />
            <Select mode="multiple" options={alphaOptions} defaultValue={["a10", "c12", "d13", "e14"]} maxTagCount={2} allowClear placeholder="Please select" style={{ width: "100%" }} />
            <Select mode="multiple" options={alphaOptions} defaultValue={["a10", "c12"]} disabled placeholder="Please select" style={{ width: "100%" }} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Tags</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Type and press Enter to create new tags. Token separators: comma.</p>
          <Select mode="tags" options={alphaOptions} value={tags} onChange={(v) => setTags(v as string[])} tokenSeparators={[","]} placeholder="Type to add tags" style={{ width: "100%" }} />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Grouped</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Options grouped by category with dividers and group labels.</p>
          <Select optionGroups={groups} value={grouped} onChange={(v) => setGrouped(v as string)} placeholder="Pick a food" style={{ width: "240px" }} />
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Sizes &amp; appearances</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>All Input visual props pass through.</p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <Select options={colors} defaultValue="blue" size="small" style={{ width: "140px" }} />
            <Select options={colors} defaultValue="blue" size="medium" style={{ width: "160px" }} />
            <Select options={colors} defaultValue="blue" size="large" style={{ width: "180px" }} />
            <Select options={colors} defaultValue="blue" appearance="outline" style={{ width: "160px" }} />
            <Select options={colors} defaultValue="blue" appearance="underline" style={{ width: "160px" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
