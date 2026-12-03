import { Pagination } from "@breeze-design/react";
import { useState } from "react";

export default function PaginationDemo() {
  const [page, setPage] = useState(1);
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Pagination</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Page navigation.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Pagination page={page} total={10} onChange={setPage} />
      </section>
    </div>
  );
}
