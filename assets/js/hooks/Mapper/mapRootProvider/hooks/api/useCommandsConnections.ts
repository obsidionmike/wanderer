import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useCallback, useRef } from 'react';
import { CommandAddConnections, CommandRemoveConnections, CommandUpdateConnection } from '@/hooks/Mapper/types';

export const useCommandsConnections = () => {
  const { update } = useMapRootState();

  const ref = useRef({ update });
  ref.current = { update };

  // INFO: function form is required here, see useCommandsSystems

  const addConnections = useCallback((toAdd: CommandAddConnections) => {
    ref.current.update(({ connections }) => ({
      connections: [...connections, ...toAdd],
    }));
  }, []);

  const removeConnections = useCallback((toRemove: CommandRemoveConnections) => {
    ref.current.update(({ connections }) => ({
      connections: connections.filter(x => !toRemove.includes(x.id)),
    }));
  }, []);

  const updateConnection = useCallback((newConn: CommandUpdateConnection) => {
    ref.current.update(({ connections }) => ({
      connections: [...connections.filter(x => x.id !== newConn.id), newConn],
    }));
  }, []);

  return { addConnections, removeConnections, updateConnection };
};
