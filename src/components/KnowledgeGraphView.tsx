import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowUpRight,
  Search,
  Focus,
  Network,
} from "lucide-react";
import { BusinessDecision, BusinessDocument } from "../types/decision";

export type GraphEntityType =
  | "Business Decisions"
  | "Employees & Decision Makers"
  | "Departments"
  | "Projects"
  | "Suppliers"
  | "Documents"
  | "Business Objectives"
  | "Risks"
  | "Outcomes";

const ENTITY_TYPES: GraphEntityType[] = [
  "Business Decisions",
  "Employees & Decision Makers",
  "Departments",
  "Projects",
  "Suppliers",
  "Documents",
  "Business Objectives",
  "Risks",
  "Outcomes",
];

const ENTITY_COLORS: Record<GraphEntityType, string> = {
  "Business Decisions": "#38BDF8",
  "Employees & Decision Makers": "#22D3EE",
  Departments: "#818CF8",
  Projects: "#A78BFA",
  Suppliers: "#2DD4BF",
  Documents: "#94A3B8",
  "Business Objectives": "#60A5FA",
  Risks: "#FBBF24",
  Outcomes: "#34D399",
};

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 640;
const CENTER_X = VIEW_WIDTH / 2;
const CENTER_Y = VIEW_HEIGHT / 2;

interface GraphNode {
  id: string;
  label: string;
  fullLabel: string;
  type: GraphEntityType;
  linkedDecisionIds: string[];
  x: number;
  y: number;
}

interface GraphEdge {
  source: string;
  target: string;
  relation: string;
}

interface KnowledgeGraphViewProps {
  decisions: BusinessDecision[];
  documents: BusinessDocument[];
  onSelectDecisionById: (id: string) => void;
}

function truncateLabel(text: string, max = 22): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({
  decisions,
  documents,
  onSelectDecisionById,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<"All" | GraphEntityType>(
    "All"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isolateConnected, setIsolateConnected] = useState(false);

  // Camera state in SVG coordinates
  const [zoom, setZoom] = useState(1);
  const [cameraFocus, setCameraFocus] = useState<{ x: number; y: number }>({
    x: CENTER_X,
    y: CENTER_Y,
  });

  // Track pointer dragging vs click on the SVG viewport
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startFocusX: number;
    startFocusY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startFocusX: CENTER_X,
    startFocusY: CENTER_Y,
  });
  const svgRef = useRef<SVGSVGElement>(null);
  const cameraGroupRef = useRef<SVGGElement>(null);

  // Build collision-free sector-partitioned constellation layout
  const { nodes, edges } = useMemo(() => {
    const nodeMap = new Map<string, Omit<GraphNode, "x" | "y">>();
    const edgeList: GraphEdge[] = [];

    const ensureNode = (
      id: string,
      fullLabel: string,
      type: GraphEntityType,
      decisionId: string
    ) => {
      const existing = nodeMap.get(id);
      if (existing) {
        if (!existing.linkedDecisionIds.includes(decisionId)) {
          existing.linkedDecisionIds.push(decisionId);
        }
        return;
      }
      nodeMap.set(id, {
        id,
        label: truncateLabel(fullLabel),
        fullLabel,
        type,
        linkedDecisionIds: [decisionId],
      });
    };

    for (const dec of decisions) {
      ensureNode(dec.id, `${dec.id}: ${dec.title}`, "Business Decisions", dec.id);

      const makerId = `MAKER:${dec.decisionMaker}`;
      ensureNode(
        makerId,
        dec.decisionMaker,
        "Employees & Decision Makers",
        dec.id
      );
      edgeList.push({ source: dec.id, target: makerId, relation: "Decided by" });

      const deptId = `DEPT:${dec.department}`;
      ensureNode(deptId, dec.department, "Departments", dec.id);
      edgeList.push({ source: dec.id, target: deptId, relation: "Department" });

      const objId = `OBJ:${dec.id}`;
      ensureNode(objId, dec.businessObjective, "Business Objectives", dec.id);
      edgeList.push({ source: dec.id, target: objId, relation: "Objective" });

      const docObj = documents.find((d) => d.id === dec.sourceDocumentId);
      const docId = `DOC:${dec.sourceDocumentId}`;
      ensureNode(
        docId,
        docObj ? docObj.title : dec.sourceDocumentTitle,
        "Documents",
        dec.id
      );
      edgeList.push({ source: dec.id, target: docId, relation: "Source Doc" });

      for (const sup of dec.suppliers.slice(0, 2)) {
        const supId = `SUP:${sup}`;
        ensureNode(supId, sup, "Suppliers", dec.id);
        edgeList.push({ source: dec.id, target: supId, relation: "Supplier" });
      }

      for (const proj of dec.projects.slice(0, 1)) {
        const projId = `PROJ:${proj}`;
        ensureNode(projId, proj, "Projects", dec.id);
        edgeList.push({ source: dec.id, target: projId, relation: "Project" });
      }

      if (dec.risksIdentified[0]) {
        const riskId = `RISK:${dec.id}`;
        ensureNode(riskId, dec.risksIdentified[0], "Risks", dec.id);
        edgeList.push({ source: dec.id, target: riskId, relation: "Risk" });
      }

      const outText = dec.recordedOutcome || dec.expectedOutcome;
      if (outText) {
        const outId = `OUT:${dec.id}`;
        ensureNode(outId, outText, "Outcomes", dec.id);
        edgeList.push({ source: dec.id, target: outId, relation: "Outcome" });
      }
    }

    const allNodes = Array.from(nodeMap.values());
    const decisionNodes = allNodes.filter(
      (n) => n.type === "Business Decisions"
    );
    const otherNodes = allNodes.filter((n) => n.type !== "Business Decisions");
    const positioned = new Map<string, GraphNode>();

    const decCount = Math.max(1, decisionNodes.length);
    const rx = decCount <= 1 ? 0 : 195;
    const ry = decCount <= 1 ? 0 : 132;

    decisionNodes.forEach((n, idx) => {
      const angle = (idx / decCount) * Math.PI * 2 - Math.PI / 2;
      positioned.set(n.id, {
        ...n,
        x: CENTER_X + Math.cos(angle) * rx,
        y: CENTER_Y + Math.sin(angle) * ry,
      });
    });

    // Group unique (single-decision) peripheral nodes into each decision's non-overlapping outward sector
    const singleOwnerGroups = new Map<string, Omit<GraphNode, "x" | "y">[]>();
    const sharedNodes: Omit<GraphNode, "x" | "y">[] = [];

    for (const node of otherNodes) {
      if (node.linkedDecisionIds.length === 1) {
        const ownerId = node.linkedDecisionIds[0];
        const bucket = singleOwnerGroups.get(ownerId) || [];
        bucket.push(node);
        singleOwnerGroups.set(ownerId, bucket);
      } else {
        sharedNodes.push(node);
      }
    }

    const sectorSpan = (Math.PI * 2) / decCount;
    const usableWedge = Math.min(Math.PI * 0.85, sectorSpan * 0.84);

    decisionNodes.forEach((decNode, decIdx) => {
      const hub = positioned.get(decNode.id)!;
      const baseAngle =
        decCount === 1
          ? -Math.PI / 2
          : (decIdx / decCount) * Math.PI * 2 - Math.PI / 2;
      const children = (singleOwnerGroups.get(decNode.id) || []).sort(
        (a, b) => ENTITY_TYPES.indexOf(a.type) - ENTITY_TYPES.indexOf(b.type)
      );

      children.forEach((child, cIdx) => {
        const count = children.length;
        const frac = count === 1 ? 0 : cIdx / (count - 1) - 0.5;
        const angle =
          decCount === 1
            ? (cIdx / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2
            : baseAngle + frac * usableWedge;
        const radialDist = cIdx % 2 === 0 ? 112 : 158;
        positioned.set(child.id, {
          ...child,
          x: clamp(hub.x + Math.cos(angle) * radialDist, 58, VIEW_WIDTH - 58),
          y: clamp(hub.y + Math.sin(angle) * radialDist, 54, VIEW_HEIGHT - 54),
        });
      });
    });

    // Place multi-decision shared bridge entities at the centroid of their linked decision hubs
    sharedNodes.forEach((node, idx) => {
      const owners = node.linkedDecisionIds
        .map((did) => positioned.get(did))
        .filter((n): n is GraphNode => Boolean(n));
      const avgX =
        owners.reduce((acc, o) => acc + o.x, 0) / Math.max(1, owners.length);
      const avgY =
        owners.reduce((acc, o) => acc + o.y, 0) / Math.max(1, owners.length);
      // Slight deterministic offset so multiple shared nodes don't stack at exact centroid
      const offsetAngle = (idx * 2.1) % (Math.PI * 2);
      const offsetDist = 26 + (idx % 3) * 14;
      positioned.set(node.id, {
        ...node,
        x: clamp(
          avgX + Math.cos(offsetAngle) * offsetDist,
          58,
          VIEW_WIDTH - 58
        ),
        y: clamp(
          avgY + Math.sin(offsetAngle) * offsetDist,
          54,
          VIEW_HEIGHT - 54
        ),
      });
    });

    // Deterministic collision-avoidance passes for peripheral nodes
    const finalNodes = Array.from(positioned.values());
    const minSeparation = 50;
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < finalNodes.length; i++) {
        const a = finalNodes[i];
        if (a.type === "Business Decisions") continue;
        for (let j = 0; j < finalNodes.length; j++) {
          if (i === j) continue;
          const b = finalNodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          const required = b.type === "Business Decisions" ? 72 : minSeparation;
          if (dist < required) {
            const push = (required - dist) * 0.55;
            a.x = clamp(a.x + (dx / dist) * push, 56, VIEW_WIDTH - 56);
            a.y = clamp(a.y + (dy / dist) * push, 52, VIEW_HEIGHT - 52);
          }
        }
      }
    }

    return {
      nodes: finalNodes,
      edges: edgeList,
    };
  }, [decisions, documents]);

  const nodeById = useMemo(
    () => new Map(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const decisionById = useMemo(
    () => new Map(decisions.map((d) => [d.id, d])),
    [decisions]
  );

  const selectedNode = useMemo(
    () => (selectedNodeId ? nodeById.get(selectedNodeId) || null : null),
    [nodeById, selectedNodeId]
  );

  const hoveredNode = useMemo(
    () => (hoveredNodeId ? nodeById.get(hoveredNodeId) || null : null),
    [nodeById, hoveredNodeId]
  );

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );
  }, [edges, selectedNode]);

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedNode) return set;
    set.add(selectedNode.id);
    for (const edge of connectedEdges) {
      set.add(edge.source);
      set.add(edge.target);
    }
    return set;
  }, [selectedNode, connectedEdges]);

  const hoveredConnectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!hoveredNode) return set;
    set.add(hoveredNode.id);
    for (const edge of edges) {
      if (edge.source === hoveredNode.id) set.add(edge.target);
      else if (edge.target === hoveredNode.id) set.add(edge.source);
    }
    return set;
  }, [edges, hoveredNode]);

  const visibleNodeIds = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let baseIds: Set<string>;

    if (activeFilter === "All" && !q) {
      baseIds = new Set(nodes.map((n) => n.id));
    } else {
      const matching = new Set(
        nodes
          .filter((n) => {
            const matchesType =
              activeFilter === "All" || n.type === activeFilter;
            const matchesQuery =
              !q ||
              n.fullLabel.toLowerCase().includes(q) ||
              n.type.toLowerCase().includes(q);
            return matchesType && matchesQuery;
          })
          .map((n) => n.id)
      );
      for (const edge of edges) {
        if (matching.has(edge.source)) matching.add(edge.target);
        if (matching.has(edge.target)) matching.add(edge.source);
      }
      baseIds = matching;
    }

    if (isolateConnected && selectedNode) {
      return new Set(
        Array.from(baseIds).filter((id) => connectedNodeIds.has(id))
      );
    }

    return baseIds;
  }, [
    nodes,
    edges,
    activeFilter,
    searchTerm,
    isolateConnected,
    selectedNode,
    connectedNodeIds,
  ]);

  // Spring-driven pan + zoom camera for fluid Google Flow transitions
  const springConfig = useMemo(
    () =>
      prefersReducedMotion
        ? { stiffness: 1000, damping: 100, mass: 0.1 }
        : { stiffness: 165, damping: 24, mass: 0.9 },
    [prefersReducedMotion]
  );

  const camX = useSpring(CENTER_X, springConfig);
  const camY = useSpring(CENTER_Y, springConfig);
  const camScale = useSpring(1, springConfig);

  useEffect(() => {
    if (prefersReducedMotion) {
      camX.jump(cameraFocus.x);
      camY.jump(cameraFocus.y);
      camScale.jump(zoom);
    } else {
      camX.set(cameraFocus.x);
      camY.set(cameraFocus.y);
      camScale.set(zoom);
    }
  }, [cameraFocus.x, cameraFocus.y, zoom, camX, camY, camScale, prefersReducedMotion]);

  useEffect(() => {
    const applyTransform = () => {
      const g = cameraGroupRef.current;
      if (!g) return;
      const fx = camX.get();
      const fy = camY.get();
      const s = camScale.get();
      const tx = CENTER_X - fx * s;
      const ty = CENTER_Y - fy * s;
      g.setAttribute(
        "transform",
        `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${s.toFixed(4)})`
      );
    };

    applyTransform();
    const unsubX = camX.on("change", applyTransform);
    const unsubY = camY.on("change", applyTransform);
    const unsubS = camScale.on("change", applyTransform);
    return () => {
      unsubX();
      unsubY();
      unsubS();
    };
  }, [camX, camY, camScale]);

  const resetCamera = useCallback((clearSelection = true) => {
    if (clearSelection) {
      setSelectedNodeId(null);
    }
    setCameraFocus({ x: CENTER_X, y: CENTER_Y });
    setZoom(1);
  }, []);

  const focusOnNode = useCallback(
    (nodeId: string, allowToggleOut = true) => {
      const target = nodeById.get(nodeId);
      if (!target) return;

      // Clicking the currently zoomed-in node toggles smoothly back out to overview
      if (allowToggleOut && selectedNodeId === nodeId && zoom > 1.15) {
        resetCamera(true);
        return;
      }

      // Compute weighted focus centroid of the node and its direct neighbors so the whole cluster frames nicely
      const neighborNodes = edges
        .filter((e) => e.source === nodeId || e.target === nodeId)
        .map((e) => (e.source === nodeId ? e.target : e.source))
        .map((nid) => nodeById.get(nid))
        .filter((n): n is GraphNode => Boolean(n));

      let fx = target.x;
      let fy = target.y;
      if (neighborNodes.length > 0) {
        const nAvgX =
          neighborNodes.reduce((s, n) => s + n.x, 0) / neighborNodes.length;
        const nAvgY =
          neighborNodes.reduce((s, n) => s + n.y, 0) / neighborNodes.length;
        fx = target.x * 0.7 + nAvgX * 0.3;
        fy = target.y * 0.7 + nAvgY * 0.3;
      }

      setSelectedNodeId(nodeId);
      setCameraFocus({ x: fx, y: fy });
      setZoom(target.type === "Business Decisions" ? 1.72 : 1.9);
    },
    [nodeById, edges, selectedNodeId, zoom, resetCamera]
  );

  // Allow Escape key to zoom back out smoothly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (selectedNodeId || zoom !== 1)) {
        resetCamera(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNodeId, zoom, resetCamera]);

  // Pointer drag-to-pan on canvas when zoomed in
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startFocusX: cameraFocus.x,
      startFocusY: cameraFocus.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStateRef.current.active || !svgRef.current) return;
    const dxPx = e.clientX - dragStateRef.current.startClientX;
    const dyPx = e.clientY - dragStateRef.current.startClientY;
    if (Math.hypot(dxPx, dyPx) > 4) {
      dragStateRef.current.moved = true;
    }
    if (!dragStateRef.current.moved) return;

    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = VIEW_WIDTH / Math.max(1, rect.width);
    const scaleY = VIEW_HEIGHT / Math.max(1, rect.height);
    const nextX = clamp(
      dragStateRef.current.startFocusX - (dxPx * scaleX) / zoom,
      120,
      VIEW_WIDTH - 120
    );
    const nextY = clamp(
      dragStateRef.current.startFocusY - (dyPx * scaleY) / zoom,
      90,
      VIEW_HEIGHT - 90
    );
    setCameraFocus({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleCanvasBackgroundClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (dragStateRef.current.moved) return;
    if (e.target === e.currentTarget && (selectedNodeId || zoom !== 1)) {
      resetCamera(true);
    }
  };

  const isZoomed = zoom > 1.15;
  const activePreviewNode = hoveredNode || selectedNode;

  if (decisions.length === 0) {
    return (
      <div className="bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-xl p-10 text-center">
        <h3 className="text-base font-semibold text-white">
          No Decision Nodes in Current Scope
        </h3>
        <p className="text-xs text-slate-400 mt-1.5 max-w-md mx-auto">
          Upload a business document in Document Intelligence or switch the
          record scope back to All Records to explore the decision knowledge
          graph.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter & Camera Control Bar */}
      <div className="bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Quick Decision Jump Bar for instant uncluttered exploration */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">Focus hub:</span>
            <button
              type="button"
              onClick={() => resetCamera(true)}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                !selectedNodeId && zoom === 1
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                  : "text-slate-300 hover:text-white bg-white/[0.04] border border-white/10"
              }`}
            >
              Full Overview
            </button>
            {decisions.slice(0, 7).map((dec) => {
              const isCurrent = selectedNodeId === dec.id;
              return (
                <button
                  key={dec.id}
                  type="button"
                  onClick={() => focusOnNode(dec.id, true)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-lg transition-colors whitespace-nowrap ${
                    isCurrent
                      ? "bg-sky-500/25 text-sky-200 border border-sky-400/50"
                      : "text-slate-300 hover:text-white bg-white/[0.04] border border-white/10"
                  }`}
                  title={dec.title}
                >
                  {dec.id}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Filter graph entities by name or category"
                placeholder="Find entity..."
                className="w-36 sm:w-44 pl-8 pr-2.5 py-1.5 text-xs border border-white/15 rounded-lg bg-black/35 text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsolateConnected((v) => !v)}
              disabled={!selectedNode}
              title="Show only nodes connected to the selected dot"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap disabled:opacity-40 ${
                isolateConnected && selectedNode
                  ? "bg-cyan-500/20 border-cyan-400/45 text-cyan-200"
                  : "bg-white/[0.04] border-white/15 text-slate-300 hover:text-white hover:bg-white/[0.08]"
              }`}
            >
              {isolateConnected ? (
                <Focus className="w-3.5 h-3.5" />
              ) : (
                <Network className="w-3.5 h-3.5" />
              )}
              <span>{isolateConnected ? "Orbit Isolated" : "Isolate Orbit"}</span>
            </button>

            <div className="flex items-center gap-1 bg-black/30 border border-white/10 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0.8, +(zoom - 0.3).toFixed(2));
                  setZoom(next);
                  if (next <= 1.05) {
                    setCameraFocus({ x: CENTER_X, y: CENTER_Y });
                  }
                }}
                className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                aria-label="Zoom out graph"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-mono tabular-nums text-slate-300 min-w-[42px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(2.4, +(zoom + 0.3).toFixed(2));
                  setZoom(next);
                }}
                className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                aria-label="Zoom in graph"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => resetCamera(true)}
                className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                aria-label="Reset camera overview"
                title="Reset to full overview"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Entity Type Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => setActiveFilter("All")}
            className={`relative px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeFilter === "All"
                ? "text-white"
                : "text-slate-300 hover:text-white bg-white/[0.04] border border-white/10"
            }`}
          >
            {activeFilter === "All" && (
              <motion.span
                layoutId="flowGraphEntityFilter"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 border border-cyan-400/40"
              />
            )}
            <span className="relative z-10 tabular-nums">
              All ({nodes.length})
            </span>
          </button>

          {ENTITY_TYPES.map((type) => {
            const isActive = activeFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setActiveFilter(type)}
                className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? "text-white"
                    : "text-slate-300 hover:text-white bg-white/[0.04] border border-white/10"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="flowGraphEntityFilter"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 border border-cyan-400/40"
                  />
                )}
                <span
                  className="relative z-10 w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: ENTITY_COLORS[type] }}
                />
                <span className="relative z-10">{type}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Graph Canvas + Entity Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#0B101A]/90 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden relative min-h-[560px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.09),transparent_62%)]"
          />

          {/* Top Canvas Readout Strip (Preview on hover or current focus) */}
          <div className="pointer-events-none absolute top-3.5 left-4 right-4 z-20 flex items-center justify-between gap-4">
            <div className="min-w-0">
              {activePreviewNode ? (
                <div className="inline-flex items-center gap-2 bg-[#0D131F]/90 backdrop-blur-md border border-white/10 rounded-lg px-3 py-1.5 max-w-full">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: ENTITY_COLORS[activePreviewNode.type],
                    }}
                  />
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {activePreviewNode.type}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-xs font-medium text-white truncate">
                    {activePreviewNode.fullLabel}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-400">
                  Click any dot to zoom into its decision network · Hover to
                  preview entities
                </span>
              )}
            </div>

            {isZoomed && (
              <button
                type="button"
                onClick={() => resetCamera(true)}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-200 bg-[#0D131F]/90 hover:bg-cyan-500/20 border border-cyan-400/35 rounded-lg transition-colors shrink-0"
              >
                <ZoomOut className="w-3.5 h-3.5" />
                <span>Zoom Out</span>
              </button>
            )}
          </div>

          <svg
            ref={svgRef}
            role="img"
            aria-label="Interactive decision intelligence knowledge graph"
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onClick={handleCanvasBackgroundClick}
            className="relative z-10 w-full h-[560px] select-none cursor-grab active:cursor-grabbing"
          >
            <g ref={cameraGroupRef}>
              {/* Subtle Orbital Reference Ellipses */}
              <ellipse
                cx={CENTER_X}
                cy={CENTER_Y}
                rx={195}
                ry={132}
                fill="none"
                stroke="rgba(56,189,248,0.16)"
                strokeWidth={1 / Math.max(1, zoom)}
                strokeDasharray="4 5"
                className="pointer-events-none"
              />
              <ellipse
                cx={CENTER_X}
                cy={CENTER_Y}
                rx={355}
                ry={245}
                fill="none"
                stroke="rgba(148,163,184,0.12)"
                strokeWidth={1 / Math.max(1, zoom)}
                strokeDasharray="3 6"
                className="pointer-events-none"
              />

              {/* Edges */}
              {edges.map((edge, idx) => {
                if (
                  !visibleNodeIds.has(edge.source) ||
                  !visibleNodeIds.has(edge.target)
                ) {
                  return null;
                }
                const s = nodeById.get(edge.source);
                const t = nodeById.get(edge.target);
                if (!s || !t) return null;

                const isHighlighted =
                  selectedNode &&
                  (edge.source === selectedNode.id ||
                    edge.target === selectedNode.id);
                const isHoveredEdge =
                  hoveredNode &&
                  (edge.source === hoveredNode.id ||
                    edge.target === hoveredNode.id);

                const midX = (s.x + t.x) / 2;
                const midY = (s.y + t.y) / 2;

                return (
                  <g
                    key={`${edge.source}-${edge.target}-${idx}`}
                    className="pointer-events-none"
                  >
                    <line
                      x1={s.x}
                      y1={s.y}
                      x2={t.x}
                      y2={t.y}
                      stroke={
                        isHighlighted || isHoveredEdge
                          ? "#22D3EE"
                          : "rgba(148,163,184,0.28)"
                      }
                      strokeWidth={
                        (isHighlighted || isHoveredEdge ? 2 : 1) /
                        Math.max(1, zoom * 0.72)
                      }
                      strokeOpacity={
                        selectedNode
                          ? isHighlighted
                            ? 0.95
                            : 0.14
                          : isHoveredEdge
                          ? 0.9
                          : 0.55
                      }
                    />
                    {isHighlighted && (
                      <text
                        x={midX}
                        y={midY - 4}
                        textAnchor="middle"
                        style={{
                          fontSize: `${Math.max(6.2, 9.2 / Math.sqrt(zoom))}px`,
                        }}
                        className="font-medium fill-cyan-300"
                      >
                        {edge.relation}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                if (!visibleNodeIds.has(node.id)) return null;
                const isSelected = selectedNode?.id === node.id;
                const isHovered = hoveredNode?.id === node.id;
                const isDecision = node.type === "Business Decisions";
                const isNeighbor = connectedNodeIds.has(node.id);

                const opacity = selectedNode
                  ? isNeighbor || isHovered
                    ? 1
                    : 0.16
                  : hoveredNode
                  ? hoveredConnectedNodeIds.has(node.id)
                    ? 1
                    : 0.32
                  : 1;

                // Show labels selectively to keep the graph uncluttered and legible:
                // Always show Decision hubs, focused node + its neighbors, hovered node, or active search matches
                const searchLower = searchTerm.trim().toLowerCase();
                const matchesSearch =
                  searchLower.length > 0 &&
                  (node.fullLabel.toLowerCase().includes(searchLower) ||
                    node.type.toLowerCase().includes(searchLower));
                const showLabel =
                  isDecision ||
                  isSelected ||
                  isHovered ||
                  matchesSearch ||
                  (selectedNode !== null && isNeighbor);

                const color = ENTITY_COLORS[node.type];
                const baseRadius = isDecision ? 12 : 7.5;
                const radius =
                  baseRadius / (zoom > 1.2 ? Math.pow(zoom, 0.35) : 1);
                const fontSize = isDecision
                  ? Math.max(7.2, 10.5 / Math.pow(zoom, 0.48))
                  : Math.max(6.5, 9.2 / Math.pow(zoom, 0.48));

                const displayText = isDecision
                  ? node.id
                  : truncateLabel(node.fullLabel, isZoomed ? 26 : 19);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${node.type}: ${node.fullLabel}`}
                    aria-pressed={isSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dragStateRef.current.moved) return;
                      focusOnNode(node.id, true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        focusOnNode(node.id, true);
                      }
                    }}
                    onFocus={() => setHoveredNodeId(node.id)}
                    onBlur={() =>
                      setHoveredNodeId((prev) =>
                        prev === node.id ? null : prev
                      )
                    }
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() =>
                      setHoveredNodeId((prev) =>
                        prev === node.id ? null : prev
                      )
                    }
                    className="cursor-pointer focus:outline-none"
                    style={{ opacity, transition: "opacity 180ms ease" }}
                  >
                    {/* Generous invisible hit target for easy clicking */}
                    <circle r={radius + 9} fill="transparent" />

                    {(isSelected || isHovered) && (
                      <circle
                        r={radius + 5}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.6 / Math.max(1, zoom * 0.6)}
                        strokeOpacity={isSelected ? 0.8 : 0.5}
                      />
                    )}
                    <circle
                      r={radius}
                      fill={color}
                      stroke={isSelected ? "#FFFFFF" : "#0B101A"}
                      strokeWidth={(isSelected ? 2.2 : 1.6) / Math.max(1, zoom * 0.6)}
                    />
                    {showLabel && (
                      <text
                        y={radius + fontSize + 3}
                        textAnchor="middle"
                        style={{
                          fontSize: `${fontSize}px`,
                          paintOrder: "stroke",
                          stroke: "#0B101A",
                          strokeWidth: 3 / Math.max(1, zoom * 0.6),
                          strokeLinejoin: "round",
                        }}
                        className={`pointer-events-none ${
                          isSelected
                            ? "font-semibold fill-white"
                            : isDecision
                            ? "font-semibold fill-sky-200"
                            : "font-medium fill-slate-200"
                        }`}
                      >
                        {displayText}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Bottom-Left Subtle Camera Hint */}
          <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-20 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {isZoomed
                ? "Click focused dot again or empty space to zoom out · Drag to pan"
                : "Click any dot to zoom in smoothly · Hover dots to inspect labels"}
            </span>
          </div>
        </div>

        {/* Entity Inspector */}
        <aside className="lg:col-span-4 bg-[#121826]/80 backdrop-blur-md border border-white/10 rounded-xl p-5 flex flex-col justify-between">
          {selectedNode ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: ENTITY_COLORS[selectedNode.type],
                      }}
                    />
                    <span>{selectedNode.type}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetCamera(true)}
                    className="text-[11px] text-slate-400 hover:text-white transition-colors"
                  >
                    Clear Focus
                  </button>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-white leading-snug">
                  {selectedNode.fullLabel}
                </h3>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="text-xs font-medium text-slate-400 mb-2">
                  Connected Graph Entities ({connectedEdges.length})
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {connectedEdges.map((edge, idx) => {
                    const otherId =
                      edge.source === selectedNode.id
                        ? edge.target
                        : edge.source;
                    const otherNode = nodeById.get(otherId);
                    if (!otherNode) return null;
                    return (
                      <button
                        key={`${otherId}-${idx}`}
                        type="button"
                        onClick={() => focusOnNode(otherId, false)}
                        className="w-full text-left p-2.5 rounded-lg border border-white/10 bg-white/[0.04] hover:border-cyan-400/40 hover:bg-white/[0.08] transition-all duration-200"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                          <span>
                            {edge.relation} · {otherNode.type}
                          </span>
                          <span className="text-[10px] text-cyan-300/80">
                            Zoom to node
                          </span>
                        </div>
                        <div className="text-xs font-medium text-slate-100 mt-0.5">
                          {otherNode.fullLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="text-xs font-medium text-slate-400 mb-2">
                  Linked Business Decisions
                </div>
                <div className="space-y-1.5">
                  {selectedNode.linkedDecisionIds.map((did) => {
                    const dec = decisionById.get(did);
                    if (!dec) return null;
                    return (
                      <button
                        key={did}
                        type="button"
                        onClick={() => onSelectDecisionById(did)}
                        className="w-full flex items-center justify-between gap-2 text-left text-xs font-medium text-cyan-300 hover:text-cyan-200 py-1 transition-colors"
                      >
                        <span className="truncate">
                          {dec.id}: {dec.title}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Entity Inspector
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Click any node on the constellation map to smoothly zoom in
                  and inspect its connected decision makers, suppliers, risks,
                  source documents, and outcomes.
                </p>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="text-xs font-medium text-slate-400 mb-2">
                  Decision Hubs ({decisions.length})
                </div>
                <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  {decisions.map((dec) => (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => focusOnNode(dec.id, false)}
                      className="w-full text-left p-2.5 rounded-lg border border-white/10 bg-white/[0.04] hover:border-cyan-400/40 hover:bg-white/[0.08] transition-all duration-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-sky-300">
                          {dec.id}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {dec.department}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-100 mt-0.5 truncate">
                        {dec.title}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};


