import { useCallback, useState } from "react";
import { List, DndProvider, type ListItem, type ListGroup, type ListDragInfo } from "@breeze-design/react";

interface Msg {
  id: string;
  from: string;
  subject: string;
  preview: string;
  unread: boolean;
  lines: number;
}

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}
    >
      <h2
        style={{
          margin: "0 0 4px",
          fontSize: "18px",
          fontWeight: 600,
          color: "var(--breeze-text)",
        }}
      >
        {title}
      </h2>
      {hint && (
        <p
          style={{
            margin: "0 0 20px",
            fontSize: "13px",
            color: "var(--breeze-text-2)",
          }}
        >
          {hint}
        </p>
      )}
      {children}
    </section>
  );
}

const NAMES = [
  "Alice", "Bob", "Carol", "David", "Eve", "Frank", "Grace",
  "Henry", "Ivy", "Jack", "Kate", "Leo", "Mia", "Noah",
];

function makeItems(count: number, offset = 0): ListItem<Msg>[] {
  const items: ListItem<Msg>[] = [];
  for (let i = 0; i < count; i++) {
    const idx = offset + i;
    const lines = 1 + (idx % 5);
    items.push({
      key: `item-${idx}`,
      groupKey: idx < 50 ? "today" : idx < 100 ? "week" : "older",
      data: {
        id: `item-${idx}`,
        from: NAMES[idx % NAMES.length],
        subject: `Message #${idx} — ${"Lorem ipsum ".repeat(lines).trim()}`,
        preview:
          "This is a preview line that may wrap to multiple lines depending on the container width and the number of lines configured for this row.",
        unread: idx % 3 === 0,
        lines,
      },
    });
  }
  return items;
}

const groups: ListGroup[] = [
  { key: "today", title: "Today", headerSize: 36 },
  { key: "week", title: "This Week", headerSize: 36 },
  { key: "older", title: "Older", headerSize: 36 },
];

function MailRow({ item }: { item: ListItem<Msg> }) {
  const msg = item.data;
  return (
    <div
      style={{
        display: "flex",
        gap: "12px",
        padding: "10px 16px",
        borderBottom: "1px solid var(--breeze-stroke)",
        cursor: "default",
      }}
    >
      <div
        style={{
          width: "8px",
          height: "8px",
          borderRadius: "50%",
          marginTop: "6px",
          flexShrink: 0,
          backgroundColor: msg.unread ? "var(--breeze-brand)" : "transparent",
        }}
      />
      <div style={{ flex: "1", minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "8px",
          }}
        >
          <span
            style={{
              fontWeight: msg.unread ? 600 : 400,
              color: "var(--breeze-text)",
              fontSize: "14px",
            }}
          >
            {msg.from}
          </span>
          <span style={{ color: "var(--breeze-text-3)", fontSize: "12px" }}>
            {msg.lines} line{msg.lines > 1 ? "s" : ""}
          </span>
        </div>
        <div
          style={{
            fontSize: "13px",
            color: "var(--breeze-text-2)",
            marginTop: "2px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {msg.subject}
        </div>
        {msg.lines > 2 && (
          <div
            style={{
              fontSize: "12px",
              color: "var(--breeze-text-3)",
              marginTop: "4px",
              lineHeight: "1.4",
              display: "-webkit-box",
              WebkitLineClamp: msg.lines - 1,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {msg.preview.repeat(msg.lines)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Cross-list DnD demo: two columns, drag cards between them. */
function CrossListDemo() {
  const [left, setLeft] = useState<ListItem<Msg>[]>(() => makeItems(4, 0));
  const [right, setRight] = useState<ListItem<Msg>[]>(() => makeItems(4, 100));

  const handleDrop = useCallback(
    (info: ListDragInfo<Msg>) => {
      const { sourceListId, targetListId, dragItem, targetItem, dropPosition } = info;
      // Remove from source
      if (sourceListId === "left") {
        setLeft((prev) => prev.filter((it) => it.key !== dragItem.key));
      } else {
        setRight((prev) => prev.filter((it) => it.key !== dragItem.key));
      }
      // Insert into target
      const insert = (arr: ListItem<Msg>[]) => {
        const next = arr.filter((it) => it.key !== dragItem.key);
        const targetIdx = next.findIndex((it) => it.key === targetItem.key);
        if (targetIdx < 0) return [...next, dragItem];
        const insertAt = dropPosition === "before" ? targetIdx : targetIdx + 1;
        next.splice(insertAt, 0, dragItem);
        return next;
      };
      if (targetListId === "left") {
        setLeft((prev) => insert(prev));
      } else {
        setRight((prev) => insert(prev));
      }
    },
    [],
  );

  const colStyle: React.CSSProperties = {
    flex: 1,
    height: "320px",
    border: "1px solid var(--breeze-stroke)",
    borderRadius: "8px",
    overflow: "hidden",
  };

  const headerStyle: React.CSSProperties = {
    padding: "8px 12px",
    fontSize: "13px",
    fontWeight: 600,
    color: "var(--breeze-text-2)",
    backgroundColor: "var(--breeze-surface-2)",
    borderBottom: "1px solid var(--breeze-stroke)",
  };

  return (
    <DndProvider>
      <div style={{ display: "flex", gap: "16px" }}>
        <div style={colStyle}>
          <div style={headerStyle}>Todo ({left.length})</div>
          <div style={{ height: "calc(100% - 37px)" }}>
            <List
              id="left"
              items={left}
              draggable
              onDrop={handleDrop}
              estimatedItemSize={70}
              renderItem={(item) => <MailRow item={item} />}
            />
          </div>
        </div>
        <div style={colStyle}>
          <div style={headerStyle}>Done ({right.length})</div>
          <div style={{ height: "calc(100% - 37px)" }}>
            <List
              id="right"
              items={right}
              draggable
              onDrop={handleDrop}
              estimatedItemSize={70}
              renderItem={(item) => <MailRow item={item} />}
            />
          </div>
        </div>
      </div>
    </DndProvider>
  );
}

export default function ListDemo() {
  const [items1, setItems1] = useState(() => makeItems(2000));

  // ── 2. Drag & drop reordering ──
  const [items2, setItems2] = useState(() => makeItems(8));
  const handleDrop2 = useCallback(
    (info: { dragItem: ListItem<Msg>; targetItem: ListItem<Msg>; dropPosition: "before" | "after" }) => {
      setItems2((prev) => {
        const next = prev.filter((it) => it.key !== info.dragItem.key);
        const targetIdx = next.findIndex((it) => it.key === info.targetItem.key);
        if (targetIdx < 0) return prev;
        const insertAt = info.dropPosition === "before" ? targetIdx : targetIdx + 1;
        next.splice(insertAt, 0, info.dragItem);
        return next;
      });
    },
    [],
  );

  // ── 3. Infinite loading ──
  const [items3, setItems3] = useState(() => makeItems(30));
  const [hasMore, setHasMore] = useState(true);
  const handleLoadMore = useCallback(() => {
    // Simulate async fetch
    setTimeout(() => {
      setItems3((prev) => {
        const next = [...prev, ...makeItems(20, prev.length)];
        if (next.length >= 200) setHasMore(false);
        return next;
      });
    }, 600);
  }, []);

  // ── 4. Horizontal scroll + snap ──
  const [items4] = useState(() => makeItems(20));

  return (
    <div style={{ padding: "32px", maxWidth: "960px", margin: "0 auto" }}>
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--breeze-text)",
        }}
      >
        List
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "14px",
          color: "var(--breeze-text-2)",
        }}
      >
        High-performance virtual list with variable-height items, horizontal
        scrolling, grouping with sticky headers, scroll snapping, drag &amp;
        drop reordering, and infinite loading.
      </p>

      <Section
        title="Virtual list (2 000 items, variable height, grouped, sticky headers)"
        hint="Each row has a different height (1–5 text lines). Only visible rows are rendered. Group headers stick to the top and are pushed up by the next group."
      >
        <div style={{ height: "420px", border: "1px solid var(--breeze-stroke)", borderRadius: "8px", overflow: "hidden" }}>
          <List
            items={items1}
            groups={groups}
            renderItem={(item) => <MailRow item={item} />}
            estimatedItemSize={70}
            overscan={4}
          />
        </div>
      </Section>

      <Section
        title="Drag & drop reordering"
        hint="Drag a row and drop it before or after another row to reorder. Wrapped in <DndProvider> so the same setup enables cross-list moves."
      >
        <DndProvider>
          <div style={{ height: "360px", border: "1px solid var(--breeze-stroke)", borderRadius: "8px", overflow: "hidden" }}>
            <List
              id="single"
              items={items2}
              renderItem={(item) => <MailRow item={item} />}
              draggable
              onDrop={handleDrop2}
              estimatedItemSize={70}
            />
          </div>
        </DndProvider>
      </Section>

      <Section
        title="Cross-list drag & drop"
        hint="Drag a card from one column to another. Each List has a unique id; the onDrop callback receives sourceListId and targetListId so you can move items between lists."
      >
        <CrossListDemo />
      </Section>

      <Section
        title="Infinite loading"
        hint="Scroll near the bottom to load 20 more items. Stops after 200 items."
      >
        <div style={{ height: "420px", border: "1px solid var(--breeze-stroke)", borderRadius: "8px", overflow: "hidden" }}>
          <List
            items={items3}
            renderItem={(item) => <MailRow item={item} />}
            onLoadMore={handleLoadMore}
            hasMore={hasMore}
            loadMoreThreshold={300}
            loadingContent={
              <span style={{ fontSize: "13px", color: "var(--breeze-text-3)" }}>
                Loading more…
              </span>
            }
            estimatedItemSize={70}
          />
        </div>
      </Section>

      <Section
        title="Horizontal scroll + snap"
        hint="Items flow horizontally. Scroll snaps to each item’s start."
      >
        <div style={{ height: "160px", border: "1px solid var(--breeze-stroke)", borderRadius: "8px", overflow: "hidden" }}>
          <List
            items={items4}
            horizontal
            snap="start"
            itemSize={220}
            renderItem={(item) => (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  padding: "16px",
                  borderRight: "1px solid var(--breeze-stroke)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  boxSizing: "border-box",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: "14px", color: "var(--breeze-text)" }}>
                  {item.data.from}
                </div>
                <div style={{ fontSize: "12px", color: "var(--breeze-text-3)", marginTop: "4px" }}>
                  #{item.data.id}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "var(--breeze-text-2)",
                    marginTop: "8px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.data.subject}
                </div>
              </div>
            )}
          />
        </div>
      </Section>
    </div>
  );
}
