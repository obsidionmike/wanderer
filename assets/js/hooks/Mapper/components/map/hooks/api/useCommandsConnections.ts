import { useReactFlow, useStoreApi } from 'reactflow';
import { useCallback, useRef } from 'react';
import { CommandAddConnections, CommandRemoveConnections, CommandUpdateConnection } from '@/hooks/Mapper/types';
import { convertConnection2Edge } from '@/hooks/Mapper/components/map/helpers';

export const useCommandsConnections = () => {
  const rf = useReactFlow();
  const store = useStoreApi();
  const ref = useRef({ rf, store });
  ref.current = { rf, store };

  const addConnections = useCallback((systems: CommandAddConnections) => {
    ref.current.rf.addEdges(systems.map(convertConnection2Edge));
  }, []);

  const removeConnections = useCallback((connections: CommandRemoveConnections) => {
    ref.current.rf.deleteElements({ edges: connections.map(x => ({ id: x })) });
  }, []);

  const updateConnection = useCallback((value: CommandUpdateConnection) => {
    const { rf, store } = ref.current;
    const edge = rf.getEdge(value.id);

    if (!edge) {
      rf.addEdges([convertConnection2Edge(value)]);
      return;
    }

    // Changed in place: removing and adding the line again made it blink and dropped its selection.
    // It goes through the change handler, so several updates arriving together all apply.
    const item = { ...edge, ...convertConnection2Edge(value) };
    // @ts-expect-error 'replace' is handled by our own applyChanges, reactflow 11 has no type for it
    store.getState().onEdgesChange?.([{ id: value.id, type: 'replace', item }]);
  }, []);

  return { addConnections, removeConnections, updateConnection };
};
