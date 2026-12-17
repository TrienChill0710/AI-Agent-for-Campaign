import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { SceneNode, LayoutSceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import { isLayoutNode } from '@makeit-pod/core/artwork/model/scenegraph';

/**
 * Agent-facing Scenegraph API — mirrors Figma `figma.getNodeById` / `findAll`.
 * Reads from derived `nodes` Map (flat, kept in sync from layoutItems).
 * All ids are globally unique (layout-xxx or prefix-xxx).
 */

export function getScenegraphSnapshot(): {
  nodes: Record<string, SceneNode>;
  rootIds: string[];
} {
  const { nodes, rootIds } = useArtworkEditorStore.getState();
  return { nodes, rootIds };
}

export function getNodeById(id: string): SceneNode | null {
  const { nodes } = useArtworkEditorStore.getState();
  return nodes[id] ?? null;
}

export function getChildren(id: string): SceneNode[] {
  const node = getNodeById(id);
  if (!node) return [];
  const { nodes } = useArtworkEditorStore.getState();
  return node.children.map((cid) => nodes[cid]).filter(Boolean) as SceneNode[];
}

export function getParent(id: string): SceneNode | null {
  const node = getNodeById(id);
  if (!node?.parentId) return null;
  return getNodeById(node.parentId);
}

export function findAll(predicate?: (node: SceneNode) => boolean): SceneNode[] {
  const { nodes } = useArtworkEditorStore.getState();
  const all = Object.values(nodes);
  return predicate ? all.filter(predicate) : all;
}

export function findAllWithCriteria(
  criteria: Partial<Record<keyof SceneNode, unknown>>,
): SceneNode[] {
  return findAll((node) => {
    for (const [key, value] of Object.entries(criteria)) {
      if ((node as unknown as Record<string, unknown>)[key] !== value) return false;
    }
    return true;
  });
}

export function getRootNodes(): LayoutSceneNode[] {
  const { nodes, rootIds } = useArtworkEditorStore.getState();
  return rootIds.map((id) => nodes[id]).filter(isLayoutNode);
}

/**
 * Compute absolute bounds by walking ancestors.
 * For now sums x/y (ignores rotation/flip) — matches layout's world coords + group's local offset.
 * Group children are stored with coordinates relative to group's origin in the current model.
 */
export function getAbsoluteBounds(id: string): {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
} | null {
  const node = getNodeById(id);
  if (!node) return null;
  let x = node.xCoordinate;
  let y = node.yCoordinate;
  let cur: SceneNode | null = node;
  while (cur?.parentId) {
    const parent = getNodeById(cur.parentId);
    if (!parent) break;
    // Layout (FRAME) is world-space, its x/y is not added to child's local — child is already in layout space if not inside group
    // For group, child's x/y is relative to group, so add group's x/y
    if (parent.type === 'OBJECT') {
      x += parent.xCoordinate;
      y += parent.yCoordinate;
    }
    cur = parent;
  }
  return { x, y, width: node.width, height: node.height, rotation: node.rotation };
}

export function getAncestors(id: string): SceneNode[] {
  const ancestors: SceneNode[] = [];
  let cur = getNodeById(id);
  while (cur?.parentId) {
    const parent = getNodeById(cur.parentId);
    if (!parent) break;
    ancestors.unshift(parent);
    cur = parent;
  }
  return ancestors;
}
