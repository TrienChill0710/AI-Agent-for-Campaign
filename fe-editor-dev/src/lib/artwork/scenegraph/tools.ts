/**
 * Scenegraph tools for LLM agent — wrap src/lib/artwork/scenegraph/agentApi.ts
 * Compatible with Vercel AI SDK / OpenAI function calling / MCP.
 * Usage: import { scenegraphTools } from '@/lib/artwork/scenegraph/tools'
 *        AI SDK: tools: scenegraphTools
 */
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  findAll,
  getAbsoluteBounds,
  getAncestors,
  getChildren,
  getNodeById,
  getParent,
  getRootNodes,
  getScenegraphSnapshot,
} from './agentApi';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { inspectVectorSource } from '@/lib/artwork/vectorSource';
import { vectorPresetConfig } from '@makeit-pod/core/personalization/library';

function getRootForNode(nodeId: string): string {
  const ancestors = getAncestors(nodeId);
  // Root is FRAME layout — first ancestor that is FRAME or the node's parent if no ancestors
  const root = ancestors.find((n) => n.type === 'FRAME');
  if (root) return root.id;
  const node = getNodeById(nodeId);
  if (node?.parentId) {
    const parent = getNodeById(node.parentId);
    if (parent?.type === 'FRAME') return parent.id;
  }
  return useArtworkEditorStore.getState().rootIds[0] ?? '';
}

export const scenegraphTools = {
  getScenegraphSnapshot: {
    description:
      'Lấy toàn bộ cây scenegraph: rootIds (FRAME layouts) + nodes Map. Dùng để overview trước khi query.',
    parameters: { type: 'object' as const, properties: {}, required: [] as string[] },
    execute: async (): Promise<{ rootIds: string[]; nodes: Record<string, SceneNode> }> =>
      getScenegraphSnapshot(),
  },

  getNodeById: {
    description:
      'Lấy 1 node theo id (layout FRAME, group OBJECT, leaf TEXT/IMAGE/VECTOR/STARMAP/CROSSWORD). Trả null nếu không tồn tại.',
    parameters: {
      type: 'object' as const,
      properties: {
        id: {
          type: 'string' as const,
          description: 'nodeId global unique (layout-xxx, text-xxx...)',
        },
      },
      required: ['id'] as const,
    },
    execute: async ({ id }: { id: string }): Promise<SceneNode | null> => getNodeById(id),
  },

  getChildren: {
    description: 'Lấy children trực tiếp của FRAME (layout) hoặc OBJECT (group). Leaf trả []',
    parameters: {
      type: 'object' as const,
      properties: { id: { type: 'string' as const, description: 'parent nodeId' } },
      required: ['id'] as const,
    },
    execute: async ({ id }: { id: string }): Promise<SceneNode[]> => getChildren(id),
  },

  getParent: {
    description: 'Lấy parent của node, null nếu là FRAME root',
    parameters: {
      type: 'object' as const,
      properties: { id: { type: 'string' as const } },
      required: ['id'] as const,
    },
    execute: async ({ id }: { id: string }): Promise<SceneNode | null> => getParent(id),
  },

  getRootNodes: {
    description: 'Lấy tất cả FRAME layouts (rootIds)',
    parameters: { type: 'object' as const, properties: {}, required: [] as string[] },
    execute: async (): Promise<SceneNode[]> => getRootNodes(),
  },

  findAll: {
    description:
      "Query nodes theo predicate, vd findAll({type:'TEXT'}) hoặc findAll({type:'FRAME'})",
    parameters: {
      type: 'object' as const,
      properties: {
        filter: {
          type: 'object' as const,
          description: "Partial SceneNode filter, vd {type:'TEXT'}",
          properties: {
            type: {
              type: 'string' as const,
              description: 'FRAME | TEXT | IMAGE | VECTOR | STARMAP | CROSSWORD | OBJECT',
            },
            id: { type: 'string' as const },
          },
        },
      },
      required: [] as string[],
    },
    execute: async ({ filter }: { filter?: Partial<SceneNode> }): Promise<SceneNode[]> => {
      if (!filter || Object.keys(filter).length === 0) return findAll();
      return findAll((n) =>
        Object.entries(filter).every(
          ([k, v]) => (n as unknown as Record<string, unknown>)[k] === v,
        ),
      );
    },
  },

  getAbsoluteBounds: {
    description: 'Lấy bounds tuyệt đối (layout-local) của node, đã cộng dồn parent GROUP offsets',
    parameters: {
      type: 'object' as const,
      properties: { id: { type: 'string' as const } },
      required: ['id'] as const,
    },
    execute: async ({ id }: { id: string }) => getAbsoluteBounds(id),
  },

  getAncestors: {
    description: 'Lấy chain ancestors từ root FRAME tới parent của node',
    parameters: {
      type: 'object' as const,
      properties: { id: { type: 'string' as const } },
      required: ['id'] as const,
    },
    execute: async ({ id }: { id: string }): Promise<SceneNode[]> => getAncestors(id),
  },

  updateNodeBounds: {
    description:
      'Sửa x/y/width/height/rotation của leaf hoặc GROUP. Tự resolve layoutId từ ancestors.',
    parameters: {
      type: 'object' as const,
      properties: {
        id: { type: 'string' as const, description: 'nodeId của TEXT/IMAGE/OBJECT...' },
        x: { type: 'number' as const },
        y: { type: 'number' as const },
        width: { type: 'number' as const },
        height: { type: 'number' as const },
        rotation: { type: 'number' as const },
      },
      required: ['id'] as const,
    },
    execute: async (args: {
      id: string;
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      rotation?: number;
    }): Promise<{ ok: boolean }> => {
      const { id, ...patch } = args;
      const layoutId = getRootForNode(id);
      if (!layoutId) return { ok: false };
      const filtered: Record<string, unknown> = {};
      if (patch.x !== undefined) filtered.xCoordinate = patch.x;
      if (patch.y !== undefined) filtered.yCoordinate = patch.y;
      if (patch.width !== undefined) filtered.width = patch.width;
      if (patch.height !== undefined) filtered.height = patch.height;
      if (patch.rotation !== undefined) filtered.rotation = patch.rotation;
      useArtworkEditorStore.getState().updateLayerBounds(layoutId, id, filtered as never);
      return { ok: true };
    },
  },

  deleteNode: {
    description: 'Xóa node (leaf hoặc GROUP) khỏi parent FRAME/GROUP',
    parameters: {
      type: 'object' as const,
      properties: { id: { type: 'string' as const } },
      required: ['id'] as const,
    },
    execute: async ({ id }: { id: string }): Promise<{ ok: boolean }> => {
      const layoutId = getRootForNode(id);
      if (!layoutId) return { ok: false };
      useArtworkEditorStore.getState().removeLayer(layoutId, id);
      return { ok: true };
    },
  },

  createTextNode: {
    description:
      'Tạo TEXT node mới trong FRAME layout. Nếu không có layoutId thì dùng FRAME đầu tiên. Dùng cho mọi prompt tạo text, text lấy từ user.',
    parameters: {
      type: 'object' as const,
      properties: {
        layoutId: { type: 'string' as const, description: 'FRAME id, vd 60' },
        text: { type: 'string' as const, description: 'nội dung text, lấy từ prompt user' },
        x: { type: 'number' as const, description: 'x trong FRAME (mặc định 100)' },
        y: { type: 'number' as const, description: 'y trong FRAME (mặc định 100)' },
      },
      required: ['text'] as const,
    },
    execute: async ({
      layoutId,
      text,
      x,
      y,
    }: {
      layoutId?: string;
      text: string;
      x?: number;
      y?: number;
    }): Promise<{ id: string | null }> => {
      const state = useArtworkEditorStore.getState();
      const targetId = layoutId ?? state.rootIds[0];
      if (!targetId) return { id: null };
      const id = state.addTextLayer(targetId, x ?? 100, y ?? 100);
      if (!id) return { id: null };
      if (text) state.updateTextContent(targetId, id, { text });
      return { id };
    },
  },

  updateTextContent: {
    description: 'Đổi nội dung text của TEXT node đã tồn tại',
    parameters: {
      type: 'object' as const,
      properties: {
        id: { type: 'string' as const, description: 'TEXT nodeId' },
        text: { type: 'string' as const, description: 'nội dung mới' },
      },
      required: ['id', 'text'] as const,
    },
    execute: async ({ id, text }: { id: string; text: string }): Promise<{ ok: boolean }> => {
      const layoutId = getRootForNode(id);
      if (!layoutId) return { ok: false };
      useArtworkEditorStore.getState().updateTextContent(layoutId, id, { text });
      return { ok: true };
    },
  },

  // Generic CRUD — gom create/read/update/delete về nodeId
  createNode: {
    description:
      'Tạo node mới (TEXT/IMAGE/VECTOR) trong FRAME. kind=text|image|vector, text cho TEXT, src cho IMAGE/VECTOR.',
    parameters: {
      type: 'object' as const,
      properties: {
        kind: {
          type: 'string' as const,
          description: 'text | image | vector | starmap | crossword',
        },
        layoutId: { type: 'string' as const, description: 'FRAME id, mặc định FRAME đầu' },
        text: { type: 'string' as const, description: 'cho kind=text' },
        src: { type: 'string' as const, description: 'cho kind=image/vector' },
        x: { type: 'number' as const },
        y: { type: 'number' as const },
      },
      required: ['kind'] as const,
    },
    execute: async (args: {
      kind: string;
      layoutId?: string;
      text?: string;
      src?: string;
      x?: number;
      y?: number;
    }): Promise<{ id: string | null }> => {
      const state = useArtworkEditorStore.getState();
      const targetId = args.layoutId ?? state.rootIds[0];
      if (!targetId) return { id: null };
      const kind = args.kind.toLowerCase();
      if (kind === 'text') {
        const id = state.addTextLayer(targetId, args.x ?? 100, args.y ?? 100);
        if (id && args.text) state.updateTextContent(targetId, id, { text: args.text });
        return { id };
      }
      if (kind === 'image') {
        const size = args.src ? await inspectImageSource(args.src) : null;
        return {
          id: state.addImageLayer(
            targetId,
            args.x ?? 100,
            args.y ?? 100,
            args.src,
            { dynamic: true }, // dynamic image config
            undefined,
            undefined,
            size ? { naturalWidth: size.width, naturalHeight: size.height } : undefined,
          ),
        };
      }
      if (kind === 'vector') {
        const vector = args.src ? await inspectVectorSource(args.src) : null;
        return {
          id: state.addVectorLayer(targetId, args.x ?? 100, args.y ?? 100, {
            src: args.src,
            config: vectorPresetConfig('dynamic-vector', undefined, args.src, undefined),
            isMonochrome: false, // dynamic vector = full color
            naturalWidth: vector?.size?.width,
            naturalHeight: vector?.size?.height,
          }),
        };
      }
      if (kind === 'starmap') {
        return {
          id: state.addLayer(
            targetId,
            createDefaultArtworkStarMapLayer({
              x: args.x ?? 100,
              y: args.y ?? 100,
              zCoordinate: 0,
              diameter: 360,
            }),
          ),
        };
      }
      if (kind === 'crossword') {
        return {
          id: state.addLayer(
            targetId,
            createDefaultArtworkCrosswordLayer({
              x: args.x ?? 100,
              y: args.y ?? 100,
              zCoordinate: 0,
            }),
          ),
        };
      }
      return { id: null };
    },
  },

  updateNode: {
    description:
      'Sửa node bất kỳ qua nodeId: bounds (x/y/width/height/rotation) + text (cho TEXT). Tự resolve layout.',
    parameters: {
      type: 'object' as const,
      properties: {
        id: { type: 'string' as const },
        x: { type: 'number' as const },
        y: { type: 'number' as const },
        width: { type: 'number' as const },
        height: { type: 'number' as const },
        rotation: { type: 'number' as const },
        text: { type: 'string' as const, description: 'cho TEXT' },
      },
      required: ['id'] as const,
    },
    execute: async (args: {
      id: string;
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      rotation?: number;
      text?: string;
    }): Promise<{ ok: boolean }> => {
      const { id, text, ...bounds } = args;
      const layoutId = getRootForNode(id);
      if (!layoutId) return { ok: false };
      const state = useArtworkEditorStore.getState();
      const hasBounds = Object.keys(bounds).length > 0;
      if (hasBounds) {
        const patch: Record<string, unknown> = {};
        if (bounds.x !== undefined) patch.xCoordinate = bounds.x;
        if (bounds.y !== undefined) patch.yCoordinate = bounds.y;
        if (bounds.width !== undefined) patch.width = bounds.width;
        if (bounds.height !== undefined) patch.height = bounds.height;
        if (bounds.rotation !== undefined) patch.rotation = bounds.rotation;
        state.updateLayerBounds(layoutId, id, patch as never);
      }
      if (text !== undefined) {
        const node = getNodeById(id);
        if (node?.type === 'TEXT') state.updateTextContent(layoutId, id, { text });
      }
      return { ok: true };
    },
  },
} as const;

export type ScenegraphTools = typeof scenegraphTools;
