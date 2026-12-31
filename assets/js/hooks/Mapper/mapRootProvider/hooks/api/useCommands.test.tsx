import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useContextStore } from '@/hooks/Mapper/utils/contextStore';
import { useCommandsSystems } from './useCommandsSystems';
import { useCommandsConnections } from './useCommandsConnections';

// @ts-ignore
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockState: any;
jest.mock('@/hooks/Mapper/mapRootProvider', () => ({ useMapRootState: () => mockState }));
jest.mock('@/hooks/Mapper/mapRootProvider/hooks/useLoadSystemStatic.ts', () => ({
  useLoadSystemStatic: () => ({ addSystemStatic: () => {} }),
}));
jest.mock('@/hooks/Mapper/events', () => ({ emitMapEvent: () => {} }));

describe('live map updates that land in the same frame', () => {
  it('keeps every change', async () => {
    let api: any;
    const Child = () => {
      api = { ...useCommandsSystems(), ...useCommandsConnections() };
      return null;
    };
    const Host = () => {
      const { update, ref } = useContextStore<any>({ systems: [], connections: [], detailedKills: {} });
      mockState = { update, data: ref, outCommand: async () => ({ signatures: [] }) };
      return <Child />;
    };

    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Host />));

    await act(async () => {
      api.addSystems([{ id: '1' }]);
      api.addSystems([{ id: '2' }]);
      api.updateSystems([{ id: '1', name: 'Home' }]);
      api.addConnections([{ id: '1_2' }]);
      api.addConnections([{ id: '2_3' }]);
      await new Promise(resolve => setTimeout(resolve, 300));
    });

    expect(mockState.data.systems).toEqual([{ id: '1', name: 'Home' }, { id: '2' }]);
    expect(mockState.data.connections).toEqual([{ id: '1_2' }, { id: '2_3' }]);
    await act(async () => root.unmount());
  });
});
