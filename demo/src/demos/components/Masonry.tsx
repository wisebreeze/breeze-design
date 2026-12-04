import { useRef, useState } from "react";
import { Masonry, Button, type MasonryGap } from "@breeze-design/react";

interface Post {
  id: number;
  title: string;
  height: number;
  color: string;
}

const COLORS = ["#e8f4fd", "#fde8f4", "#e8fde8", "#fdf4e8", "#f4e8fd", "#e8fdfd"];
const TITLES = ["Sunset", "Coffee", "Mountain", "City", "Ocean", "Forest", "Desert", "Flower", "Street", "Sky", "River", "Bridge"];

function makePost(i: number): Post {
  return {
    id: i,
    title: `${TITLES[i % TITLES.length]} #${i + 1}`,
    height: 120 + ((i * 37) % 180),
    color: COLORS[i % COLORS.length],
  };
}

export default function MasonryDemo() {
  const [posts, setPosts] = useState<Post[]>(() => Array.from({ length: 8 }, (_, i) => makePost(i)));
  const [gap, setGap] = useState<MasonryGap>("md");
  const [nextId, setNextId] = useState(8);
  const [virtual, setVirtual] = useState(false);
  // Stays above every generated id so appended posts never collide with the
  // initial 0..499 range (duplicate ids break the masonry keying).
  const nextBigId = useRef(500);

  // Large dataset for the virtual-scroll demo.
  const [bigPosts, setBigPosts] = useState<Post[]>(() => Array.from({ length: 500 }, (_, i) => makePost(i)));

  const addOne = () => {
    setPosts((prev) => [...prev, makePost(nextId)]);
    setNextId((n) => n + 1);
  };

  const removeFirst = () => {
    setPosts((prev) => prev.slice(1));
  };

  const shuffle = () => {
    setPosts((prev) => [...prev].sort(() => Math.random() - 0.5));
  };

  const reset = () => {
    setPosts(Array.from({ length: 8 }, (_, i) => makePost(i)));
    setNextId(8);
  };

  const cardStyle = (p: Post): React.CSSProperties => ({
    height: `${p.height}px`,
    background: p.color,
    borderRadius: "12px",
    padding: "12px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    overflow: "hidden",
  });

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Masonry</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Responsive waterfall layout. Resize to see columns adapt; add/remove/shuffle to see reflow.
        </p>
      </header>

      <div style={{ marginBottom: "16px", display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
        <Button size="sm" variant="primary" onClick={addOne}>+ Add</Button>
        <Button size="sm" variant="default" onClick={removeFirst}>Remove first</Button>
        <Button size="sm" variant="default" onClick={shuffle}>Shuffle</Button>
        <Button size="sm" variant="default" onClick={reset}>Reset</Button>
        <span style={{ marginInlineStart: "12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>gap:</span>
        {(["xs", "sm", "md", "lg", "xl"] as const).map((g) => (
          <Button key={g} size="sm" variant={gap === g ? "primary" : "default"} onClick={() => setGap(g)}>
            {g}
          </Button>
        ))}
      </div>

      <Masonry
        data={posts}
        itemKey={(p) => p.id}
        gap={gap}
        renderItem={(p) => (
          <div style={cardStyle(p)}>
            <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--breeze-text)" }}>{p.title}</span>
            <span style={{ fontSize: "12px", color: "var(--breeze-text-3)" }}>{p.height}px tall</span>
          </div>
        )}
      />

      <h2 style={{ margin: "48px 0 16px", fontSize: "18px", fontWeight: 600 }}>Virtual scroll (500 items)</h2>
      <div style={{ marginBottom: "16px", display: "flex", gap: "8px", alignItems: "center" }}>
        <Button size="sm" variant={virtual ? "primary" : "default"} onClick={() => setVirtual((v) => !v)}>
          {virtual ? "Virtual: on" : "Virtual: off"}
        </Button>
        <Button
          size="sm"
          variant="default"
          onClick={() =>
            setBigPosts((prev) => {
              const base = nextBigId.current;
              nextBigId.current += 50;
              return [...prev, ...Array.from({ length: 50 }, (_, i) => makePost(base + i))];
            })
          }
        >
          +50 more
        </Button>
        <span style={{ fontSize: "13px", color: "var(--breeze-text-2)" }}>{bigPosts.length} items</span>
      </div>
      <Masonry
        data={bigPosts}
        itemKey={(p) => p.id}
        gap={gap}
        virtual={virtual}
        height={420}
        estimatedItemHeight={220}
        renderItem={(p) => (
          <div style={cardStyle(p)}>
            <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--breeze-text)" }}>{p.title}</span>
            <span style={{ fontSize: "12px", color: "var(--breeze-text-3)" }}>{p.height}px tall</span>
          </div>
        )}
      />
    </div>
  );
}

