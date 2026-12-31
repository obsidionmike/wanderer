import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { WindowManager } from './WindowManager';
import { WindowProps } from './types';

// @ts-ignore
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const makeWindow = (x: number, y: number): WindowProps => ({
  id: 'routes',
  position: { x, y },
  size: { width: 200, height: 100 },
  zIndex: 1,
  content: () => <div className="handle">Routes</div>,
});

const mouse = (type: string, x: number, y: number, buttons: number) =>
  new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, buttons });

describe('WindowManager dragging', () => {
  let host: HTMLDivElement;
  let root: Root;
  const onChange = jest.fn();

  const render = (windows: WindowProps[]) =>
    act(() => root.render(<WindowManager windows={windows} dragSelector=".handle" onChange={onChange} />));
  const fire = (target: EventTarget, e: Event) => act(() => void target.dispatchEvent(e));
  const wait = (ms: number) => act(() => void jest.advanceTimersByTime(ms));
  const left = () => (host.querySelector('.drag-handle') as HTMLElement).style.left;
  const handle = () => host.querySelector('.handle')!;

  beforeEach(() => {
    jest.useFakeTimers();
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 1000 });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 800 });
    onChange.mockClear();
    host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
    render([makeWindow(100, 100)]);
    wait(50);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
  });

  it('follows the mouse while the button is held and stays where it is dropped', () => {
    fire(handle(), mouse('mousedown', 110, 110, 1));
    fire(window, mouse('mousemove', 210, 110, 1));
    fire(window, mouse('mouseup', 210, 110, 0));
    fire(window, mouse('mousemove', 400, 110, 0));
    expect(left()).toBe('200px');
  });

  it('lets go when the button was released outside the page', () => {
    fire(handle(), mouse('mousedown', 110, 110, 1));
    fire(window, mouse('mousemove', 210, 110, 1));
    // no mouseup reaches the page
    fire(window, mouse('mousemove', 400, 110, 0));
    fire(window, mouse('mousemove', 500, 110, 0));
    expect(left()).toBe('200px');
  });

  it('is not pulled back by its own older position being saved', () => {
    fire(handle(), mouse('mousedown', 110, 110, 1));
    fire(window, mouse('mousemove', 210, 110, 1));
    wait(25);
    const saved = onChange.mock.calls[onChange.mock.calls.length - 1][0].windows;

    fire(window, mouse('mousemove', 310, 110, 1));
    fire(window, mouse('mouseup', 310, 110, 0));
    render(saved.map((x: WindowProps) => ({ ...x })));
    expect(left()).toBe('300px');
  });

  it('still accepts a new layout from outside', () => {
    render([makeWindow(400, 100)]);
    expect(left()).toBe('400px');
  });

  it('removes every listener it adds', () => {
    const added = jest.spyOn(window, 'addEventListener');
    const removed = jest.spyOn(window, 'removeEventListener');
    for (let i = 0; i < 3; i++) {
      fire(handle(), mouse('mousedown', 110, 110, 1));
      fire(window, mouse('mousemove', 120 + i, 110, 1));
      fire(window, mouse('mouseup', 120 + i, 110, 0));
    }
    const live = new Set(added.mock.calls.filter(([t]) => t === 'mousemove').map(([, fn]) => fn));
    removed.mock.calls.filter(([t]) => t === 'mousemove').forEach(([, fn]) => live.delete(fn));
    added.mockRestore();
    removed.mockRestore();
    expect(live.size).toBe(0);
  });
});
