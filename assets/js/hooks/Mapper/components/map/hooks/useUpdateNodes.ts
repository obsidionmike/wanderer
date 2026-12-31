import { useMapState } from '@/hooks/Mapper/components/map/MapProvider.tsx';
import { SolarSystemRawType } from '@/hooks/Mapper/types';
import { useCallback, useEffect, useRef } from 'react';
import { Node, useOnViewportChange, useReactFlow } from 'reactflow';

const useThrottle = () => {
  const throttleSeed = useRef<number | null>(null);
  // Last call made while throttled. It has to run too, otherwise systems that came into view at
  // the end of a pan or zoom stay blank until the next move.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pending = useRef<any>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const throttleFunction = useRef((func: any, delay = 200) => {
    if (throttleSeed.current) {
      pending.current = func;
      return;
    }

    func();
    throttleSeed.current = setTimeout(() => {
      throttleSeed.current = null;

      const next = pending.current;
      pending.current = null;
      if (next) {
        throttleFunction.current(next, delay);
      }
    }, delay);
  });

  return throttleFunction.current;
};

const X_OFFSET = 50;
const Y_OFFSET = 50;

const isNodeVisible = (node: Node, viewport: { x: number; y: number; width: number; height: number }) => {
  const { x: nodeX, y: nodeY } = node.position;
  const { width, height } = node;

  return (
    nodeX + (width ?? 0) + X_OFFSET > viewport.x &&
    nodeX - X_OFFSET < viewport.x + viewport.width &&
    nodeY + (height ?? 0) + Y_OFFSET > viewport.y &&
    nodeY - Y_OFFSET < viewport.y + viewport.height
  );
};

export const useUpdateNodes = (nodes: Node<SolarSystemRawType>[]) => {
  const { screenToFlowPosition } = useReactFlow();
  const throttle = useThrottle();
  const { update } = useMapState();

  const ref = useRef({ screenToFlowPosition });
  ref.current = { screenToFlowPosition };

  const getViewport = useCallback(() => {
    const clientRect = document.querySelector('.react-flow__renderer')?.getBoundingClientRect();

    if (!clientRect) {
      return;
    }

    const { screenToFlowPosition } = ref.current;

    const topLeft = screenToFlowPosition({ x: clientRect.left, y: clientRect.top });
    const bottomRight = screenToFlowPosition({ x: clientRect.right, y: clientRect.bottom });
    return {
      x: topLeft.x,
      y: topLeft.y,
      width: bottomRight.x - topLeft.x,
      height: bottomRight.y - topLeft.y,
    };
  }, []);

  const updateNodesVisibility = useCallback(() => {
    if (!nodes) {
      return;
    }

    const viewport = getViewport();
    if (!viewport) {
      const visibleNodes = new Set(nodes.map(x => x.id));
      update({ visibleNodes });
      return;
    }

    const visibleNodes = new Set(nodes.filter(x => isNodeVisible(x, viewport)).map(x => x.id));
    update({ visibleNodes });
  }, [getViewport, nodes, update]);

  const refUpdate = useRef(updateNodesVisibility);
  refUpdate.current = updateNodesVisibility;

  useOnViewportChange({
    onChange: () => throttle(() => refUpdate.current()),
    onEnd: () => throttle(() => refUpdate.current()),
  });

  useEffect(() => {
    updateNodesVisibility();
  }, [nodes, updateNodesVisibility]);
};
