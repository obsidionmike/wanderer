import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { CommandPingAdded, CommandPingCancelled } from '@/hooks/Mapper/types';
import { useCallback, useRef } from 'react';

export const useCommandPings = () => {
  const { update } = useMapRootState();
  const ref = useRef({ update });
  ref.current = { update };

  const pingAdded = useCallback((pings: CommandPingAdded) => {
    ref.current.update({ pings });
  }, []);

  const pingCancelled = useCallback(({ id }: CommandPingCancelled) => {
    ref.current.update(({ pings }) => ({ pings: pings.filter(x => x.id !== id) }));
  }, []);

  return { pingAdded, pingCancelled };
};
