import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useCallback, useRef } from 'react';
import {
  CommandAddSystems,
  CommandRemoveSystems,
  CommandUpdateSystems,
  CommandLinkSignatureToSystem,
} from '@/hooks/Mapper/types';
import { useLoadSystemStatic } from '@/hooks/Mapper/mapRootProvider/hooks/useLoadSystemStatic.ts';
import { OutCommand } from '@/hooks/Mapper/types/mapHandlers.ts';
import { DetailedKill } from '@/hooks/Mapper/types/kills';
export const useCommandsSystems = () => {
  const { update, outCommand } = useMapRootState();

  const { addSystemStatic } = useLoadSystemStatic({ systems: [] });

  const ref = useRef({ update, addSystemStatic });
  ref.current = { update, addSystemStatic };

  // INFO: store updates are queued and applied one per frame. Every update here must build on the
  // state it is applied to (function form), otherwise two changes close together lose the first one.

  const addSystems = useCallback((systemsToAdd: CommandAddSystems) => {
    const { update, addSystemStatic } = ref.current;

    systemsToAdd.forEach(sys => {
      if (sys.system_static_info) {
        addSystemStatic(sys.system_static_info);
      }
    });

    update(
      ({ systems }) => ({
        systems: [...systems.filter(sys => !systemsToAdd.some(x => sys.id === x.id)), ...systemsToAdd],
      }),
      true,
    );
  }, []);

  const removeSystems = useCallback((toRemove: CommandRemoveSystems) => {
    ref.current.update(
      ({ systems }) => ({
        systems: systems.filter(x => !toRemove.includes(parseInt(x.id))),
      }),
      true,
    );
  }, []);

  const updateSystems = useCallback((updatedSystems: CommandUpdateSystems) => {
    // The map itself gets the changed systems from the event that useMapRootHandlers emits
    ref.current.update(
      ({ systems }) => ({
        systems: systems.map(current => updatedSystems.find(x => current.id === x.id) ?? current),
      }),
      true,
    );
  }, []);

  const updateSystemSignatures = useCallback(
    async (systemId: string) => {
      // TODO need to fix it
      // @ts-ignore
      const { signatures } = await outCommand({
        type: OutCommand.getSignatures,
        data: { system_id: `${systemId}` },
      });
      ref.current.update(
        ({ systemSignatures }) => ({
          systemSignatures: { ...systemSignatures, [`${systemId}`]: signatures },
        }),
        true,
      );
    },
    [outCommand],
  );

  const updateLinkSignatureToSystem = useCallback(async (command: CommandLinkSignatureToSystem | null) => {
    const { update } = ref.current;
    update({ linkSignatureToSystem: command }, true);
  }, []);

  const updateDetailedKills = useCallback((newKillsMap: Record<string, DetailedKill[]>) => {
    ref.current.update(({ detailedKills }) => ({ detailedKills: { ...detailedKills, ...newKillsMap } }), true);
  }, []);

  return {
    addSystems,
    removeSystems,
    updateSystems,
    updateSystemSignatures,
    updateLinkSignatureToSystem,
    updateDetailedKills,
  };
};
