import { describe, expect, it, vi } from 'vitest';
import { createEventBus, type SimEvent } from '../events';
import { createInitialState } from '../state';
import { buildReport } from '../systems/stats';

describe('createEventBus', () => {
  it('delivers events only to handlers of that type', () => {
    const bus = createEventBus<SimEvent>();
    const onToast = vi.fn();
    const onWeather = vi.fn();
    bus.on('toast', onToast);
    bus.on('weather/changed', onWeather);

    bus.emit({ type: 'weather/changed', weather: 'hujan' });

    expect(onWeather).toHaveBeenCalledWith({ type: 'weather/changed', weather: 'hujan' });
    expect(onToast).not.toHaveBeenCalled();
  });

  it('supports several handlers and unsubscribing', () => {
    const bus = createEventBus<SimEvent>();
    const first = vi.fn();
    const second = vi.fn();
    const offFirst = bus.on('day/ended', first);
    bus.on('day/ended', second);

    offFirst();
    const report = buildReport(createInitialState(1));
    bus.emit({ type: 'day/ended', day: 1, cause: 'sleep', report });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('ignores events nobody listens to', () => {
    const bus = createEventBus<SimEvent>();
    expect(() => bus.emit({ type: 'toast', key: 'toast.dozedOff', tone: 'warn' })).not.toThrow();
  });
});
