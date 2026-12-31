import { Node, useReactFlow } from 'reactflow';
import { useCallback } from 'react';
import { CommandUpdateSystems } from '@/hooks/Mapper/types/mapHandlers.ts';
import { convertSystem2Node } from '../../helpers/index.ts';
import { useMapState } from '@/hooks/Mapper/components/map/MapProvider.tsx';

export const useMapUpdateSystems = () => {
  const rf = useReactFlow();

  const { update } = useMapState();

  return useCallback(
    (systems: CommandUpdateSystems) => {
      rf.setNodes((nodes: Node[]) =>
        nodes.map(node => {
          const system = systems.find(s => s.id === node.id);

          if (system) {
            return {
              ...node,
              ...convertSystem2Node(system),
            };
          } else {
            return node;
          }
        }),
      );

      update(
        ({ systems: prev }) => ({
          systems: prev.map(current => systems.find(x => current.id === x.id) ?? current),
        }),
        true,
      );
    },
    [rf, update],
  );
};
