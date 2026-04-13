"use client";

import { useRef, useEffect, useCallback } from "react";

interface WikiLink {
  source: string;
  target: string;
}

interface WikiGraphProps {
  links: WikiLink[];
  activeSlug: string | null;
  onSelect: (slug: string) => void;
}

interface NodePos {
  slug: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export default function WikiGraph({
  links,
  activeSlug,
  onSelect,
}: WikiGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<NodePos[]>([]);
  const animRef = useRef<number>(0);
  const hoveredRef = useRef<string | null>(null);

  // Extract unique slugs
  const slugs = Array.from(
    new Set(links.flatMap((l) => [l.source, l.target]))
  );

  // Initialize node positions
  useEffect(() => {
    const existing = new Map(nodesRef.current.map((n) => [n.slug, n]));
    nodesRef.current = slugs.map((slug, i) => {
      if (existing.has(slug)) return existing.get(slug)!;
      const angle = (2 * Math.PI * i) / slugs.length;
      const r = 150;
      return {
        slug,
        x: 300 + r * Math.cos(angle),
        y: 200 + r * Math.sin(angle),
        vx: 0,
        vy: 0,
      };
    });
  }, [slugs.join(",")]);

  const simulate = useCallback(() => {
    const nodes = nodesRef.current;
    const canvas = canvasRef.current;
    if (!canvas || nodes.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // Simple force-directed step
    const dt = 0.3;
    const repulsion = 3000;
    const attraction = 0.01;
    const damping = 0.85;
    const centerForce = 0.002;

    // Repulsion between all nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const f = repulsion / (dist * dist);
        const fx = (dx / dist) * f;
        const fy = (dy / dist) * f;
        nodes[i].vx += fx * dt;
        nodes[i].vy += fy * dt;
        nodes[j].vx -= fx * dt;
        nodes[j].vy -= fy * dt;
      }
    }

    // Attraction along edges
    for (const link of links) {
      const s = nodes.find((n) => n.slug === link.source);
      const t = nodes.find((n) => n.slug === link.target);
      if (!s || !t) continue;
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const f = attraction * dist;
      s.vx += (dx / dist) * f * dt;
      s.vy += (dy / dist) * f * dt;
      t.vx -= (dx / dist) * f * dt;
      t.vy -= (dy / dist) * f * dt;
    }

    // Center gravity + damping + update
    for (const node of nodes) {
      node.vx += (W / 2 - node.x) * centerForce;
      node.vy += (H / 2 - node.y) * centerForce;
      node.vx *= damping;
      node.vy *= damping;
      node.x += node.vx;
      node.y += node.vy;
      // Keep in bounds
      node.x = Math.max(50, Math.min(W - 50, node.x));
      node.y = Math.max(30, Math.min(H - 30, node.y));
    }

    // Draw
    const isDark = document.documentElement.classList.contains("dark");
    ctx.clearRect(0, 0, W, H);

    // Edges
    ctx.strokeStyle = isDark ? "#333" : "#ddd";
    ctx.lineWidth = 1;
    for (const link of links) {
      const s = nodes.find((n) => n.slug === link.source);
      const t = nodes.find((n) => n.slug === link.target);
      if (!s || !t) continue;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }

    // Nodes
    for (const node of nodes) {
      const isActive = node.slug === activeSlug;
      const isHovered = node.slug === hoveredRef.current;
      const radius = isActive ? 8 : isHovered ? 7 : 5;

      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = isActive
        ? "#2563eb"
        : isHovered
        ? "#3b82f6"
        : isDark
        ? "#666"
        : "#999";
      ctx.fill();

      // Label
      ctx.font = `${isActive || isHovered ? "bold " : ""}11px sans-serif`;
      ctx.fillStyle = isDark ? "#ccc" : "#333";
      ctx.textAlign = "center";
      const label = node.slug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
      ctx.fillText(label, node.x, node.y + radius + 14);
    }

    animRef.current = requestAnimationFrame(simulate);
  }, [links, activeSlug]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(simulate);
    return () => cancelAnimationFrame(animRef.current);
  }, [simulate]);

  // Resize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  // Click + hover handling
  const handleCanvasInteraction = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>, isClick: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const hit = nodesRef.current.find((n) => {
        const dx = n.x - mx;
        const dy = n.y - my;
        return dx * dx + dy * dy < 200; // ~14px hit target
      });

      if (isClick && hit) {
        onSelect(hit.slug);
      } else {
        hoveredRef.current = hit?.slug || null;
        canvas.style.cursor = hit ? "pointer" : "default";
      }
    },
    [onSelect]
  );

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-2 left-3 text-xs text-muted font-medium z-10">
        Topic Graph ({slugs.length} topics, {links.length} links)
      </div>
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        onClick={(e) => handleCanvasInteraction(e, true)}
        onMouseMove={(e) => handleCanvasInteraction(e, false)}
      />
    </div>
  );
}
