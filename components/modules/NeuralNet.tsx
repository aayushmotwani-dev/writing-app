"use client";

import { useMemo, useCallback, useEffect, useRef } from "react";
import { useAppStore, type NeuralNode, type NeuralEdge } from "@/store/useAppStore";
import dagre from "dagre";
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
  ReactFlowProvider,
  useReactFlow,
  ConnectionMode,
  MiniMap,
  reconnectEdge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import Icon from "@/components/ui/Icon";
import ModuleHeader from "@/components/ui/ModuleHeader";
import { play } from "@/lib/sound";
import CustomNode from "./neural-net/CustomNode";
import CustomEdge from "./neural-net/CustomEdge";

const nodeTypes = {
  custom: CustomNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

// -----------------------------------------------------------------------------
// Layout Utility
// -----------------------------------------------------------------------------
const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  
  // TB = Top to Bottom layout.
  // Add some spacing between nodes
  dagreGraph.setGraph({ rankdir: "TB", nodesep: 130, ranksep: 170 });

  nodes.forEach((node) => {
    // Estimated width and height of our custom cards
    dagreGraph.setNode(node.id, { width: 224, height: 170 });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        // We shift by half the width/height because dagre calculates the center
        x: nodeWithPosition.x - 112,
        y: nodeWithPosition.y - 85,
      },
    };
  });

  return newNodes;
};

// -----------------------------------------------------------------------------
// Canvas Content
// -----------------------------------------------------------------------------
function NeuralCanvas() {
  const book = useAppStore((s) => s.getActiveBook());
  const bookId = book?.id || '';


  const updateNodePosition = useAppStore((s) => s.updateNodePosition);
  const addNeuralNode = useAppStore((s) => s.addNeuralNode);
  const addNeuralEdge = useAppStore((s) => s.addNeuralEdge);
  const removeFromNet = useAppStore((s) => s.removeFromNet);
  const updateNeuralEdge = useAppStore((s) => s.updateNeuralEdge);
  const setNeuralNodes = useAppStore((s) => s.setNeuralNodes);

  const canvasRef = useRef<HTMLDivElement>(null);
  const { zoomIn, zoomOut, fitView, screenToFlowPosition, flowToScreenPosition } = useReactFlow();

  // Map Zustand state to React Flow state
  const initialNodes: Node[] = useMemo(() => {
    return (book?.neuralNodes || []).map((n) => ({
      id: n.id,
      type: "custom",
      position: { x: n.x, y: n.y },
      data: { 
        label: n.label, 
        color: n.color, 
        imageUrl: n.imageUrl, 
        description: n.description,
        bookId: bookId 
      },
    }));
  }, [book?.neuralNodes, bookId]);

  const initialEdges: Edge[] = useMemo(() => {
    return (book?.neuralEdges || []).map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle,
      targetHandle: e.targetHandle,
      type: "custom",
      reconnectable: true,
      data: {
        label: e.label,
        bookId: bookId,
        controlPoint: e.controlPoint,
      },
    }));
  }, [book?.neuralEdges, bookId]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Show every saved change (name, colour, image, notes), not only added or deleted cards.
  // Existing cards keep their React Flow state, such as size and selection.
  useEffect(() => {
    setNodes((current) => {
      const existing = new Map(current.map((n) => [n.id, n]));
      return initialNodes.map((n) => ({ ...existing.get(n.id), ...n }));
    });
  }, [initialNodes, setNodes]);

  useEffect(() => {
    setEdges((current) => {
      const selected = new Set(current.filter((e) => e.selected).map((e) => e.id));
      return initialEdges.map((e) => ({ ...e, selected: selected.has(e.id) }));
    });
  }, [initialEdges, setEdges]);

  // Handle Drag Stop to persist positions to Zustand
  const onNodeDragStop = useCallback(
    (event: React.MouseEvent, node: Node) => {
      updateNodePosition(bookId, node.id, node.position.x, node.position.y);
    },
    [bookId, updateNodePosition]
  );

  // Handle new connections
  const onConnect = useCallback(
    (params: Connection) => {
      const newEdge: NeuralEdge = {
        id: `edge-${crypto.randomUUID()}`,
        source: params.source,
        target: params.target,
        sourceHandle: params.sourceHandle,
        targetHandle: params.targetHandle,
      };
      addNeuralEdge(bookId, newEdge);
      play("click", useAppStore.getState().soundOn);
    },
    [bookId, addNeuralEdge]
  );

  const edgeReconnectSuccessful = useRef(true);

  const onReconnectStart = useCallback(() => {
    edgeReconnectSuccessful.current = false;
  }, []);

  // Handle re-connections (moving a wire)
  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      edgeReconnectSuccessful.current = true;
      setEdges((els) => reconnectEdge(oldEdge, newConnection, els));
      
      updateNeuralEdge(
        bookId,
        oldEdge.id,
        newConnection.source,
        newConnection.target,
        newConnection.sourceHandle,
        newConnection.targetHandle
      );
    },
    [bookId, updateNeuralEdge, setEdges]
  );

  const onReconnectEnd = useCallback(
    (_: MouseEvent | TouchEvent, edge: Edge) => {
      if (!edgeReconnectSuccessful.current) {
        setEdges((eds) => eds.filter((e) => e.id !== edge.id));
        removeFromNet(bookId, [], [edge.id]);
      }
      edgeReconnectSuccessful.current = true;
    },
    [bookId, removeFromNet, setEdges]
  );

  // Cards and the lines that hang on them go together, so one Undo brings all of them back
  const onDelete = useCallback(
    ({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) => removeFromNet(bookId, nodes.map((n) => n.id), edges.map((e) => e.id)),
    [bookId, removeFromNet]
  );

  const handleAddNode = () => {
    const colors = ["#f59e0b", "#8b5cf6", "#10b981", "#ef4444", "#3b82f6", "#ec4899"];
    const box = canvasRef.current!.getBoundingClientRect();
    const center = screenToFlowPosition({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    // Take the free place closest to the middle: walk around it in growing circles
    const isTaken = (x: number, y: number) => nodes.some((n) => Math.abs(n.position.x - x) < 250 && Math.abs(n.position.y - y) < (n.measured?.height ?? 90) / 2 + 80);
    let x = center.x - 112, y = center.y - 45;
    for (let i = 1; i < 400 && isTaken(x, y); i++) {
      x = center.x - 112 + Math.cos(i * 0.7) * i * 9;
      y = center.y - 45 + Math.sin(i * 0.7) * i * 6;
    }

    const newNode: NeuralNode = {
      id: `node-${crypto.randomUUID()}`,
      label: "New Node",
      x,
      y,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
    addNeuralNode(bookId, newNode);
    // Show the whole map if the free place is outside the picture
    const corner = flowToScreenPosition({ x, y }), end = flowToScreenPosition({ x: x + 224, y: y + 90 });
    if (corner.x < box.left || corner.y < box.top || end.x > box.right || end.y > box.bottom) setTimeout(() => fitView({ duration: 500, padding: 0.2 }), 60);
  };

  const handleAutoSort = () => {
    const layoutedNodes = getLayoutedElements(nodes, edges);
    
    // Update local React Flow state instantly so UI doesn't ignore the layout
    setNodes(layoutedNodes);
    
    // Save new positions to the global store immediately
    const updatedNeuralNodes = (book?.neuralNodes || []).map(n => {
      const layoutedNode = layoutedNodes.find(ln => ln.id === n.id);
      if (layoutedNode) {
        return {
          ...n,
          x: layoutedNode.position.x,
          y: layoutedNode.position.y,
        };
      }
      return n;
    });

    setNeuralNodes(bookId, updatedNeuralNodes);
    
    // Smoothly animate the view to fit the new layout
    setTimeout(() => {
      fitView({ duration: 800, padding: 0.3 });
    }, 50);
  };

  if (!book) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        No active book selected.
      </div>
    );
  }

  const control = (label: string, icon: "plus" | "minus" | "fit", run: () => void) => (
    <button onClick={run} aria-label={label} title={label} className="icon-btn h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11"><Icon name={icon} size={17} /></button>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="z-10 px-5 pb-4 pt-7 md:px-9 md:pt-9">
        <ModuleHeader title="Neural Net" subtitle="Map your story&rsquo;s connective tissue">
          <button onClick={handleAutoSort} disabled={nodes.length < 2} className="btn" title="Auto Layout"><Icon name="sort" size={16} /> Auto Sort</button>
          <button onClick={handleAddNode} className="btn btn-main"><Icon name="plus" size={16} /> New Node</button>
        </ModuleHeader>
      </div>

      <div ref={canvasRef} className="film relative min-h-0 flex-1 border-t border-border-color">
        <div className="panel absolute bottom-4 left-4 z-20 flex items-center p-1 md:bottom-6 md:left-6">
          {control("Zoom In", "plus", () => zoomIn({ duration: 300 }))}
          {control("Zoom Out", "minus", () => zoomOut({ duration: 300 }))}
          {control("Center Canvas", "fit", () => fitView({ duration: 500, padding: 0.2 }))}
        </div>
        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
            <p className="font-serif text-2xl">Nothing is connected yet.</p>
            <p className="mt-2 max-w-sm text-sm text-muted">Add a node for a person, a place or an idea. Then drag from its edge to another node to connect them.</p>
          </div>
        )}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          onConnect={onConnect}
          onReconnect={onReconnect}
          onReconnectStart={onReconnectStart}
          onReconnectEnd={onReconnectEnd}
          onDelete={onDelete}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesConnectable={true}
          connectionMode={ConnectionMode.Loose}
          elementsSelectable={true}
          deleteKeyCode={['Backspace', 'Delete']}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          zoomOnDoubleClick={false}
          minZoom={0.1}
          maxZoom={2}
          className="bg-transparent!"
        >
          <MiniMap 
            className="max-lg:hidden!"
            pannable
            zoomable
            nodeColor={(n) => n.data?.color as string || '#3b82f6'} 
            maskColor="color-mix(in srgb, var(--background) 65%, transparent)"
            style={{ backgroundColor: "var(--surface)", borderRadius: 12, border: "1px solid var(--border-color)", overflow: "hidden" }}
          />
        </ReactFlow>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Main Export (Wrapped with Provider)
// -----------------------------------------------------------------------------
export default function NeuralNet() {
  return (
    <ReactFlowProvider>
      <NeuralCanvas />
    </ReactFlowProvider>
  );
}
