import { useSyncExternalStore } from 'react';
export const useClockT = (clock) => useSyncExternalStore(clock.subscribe, () => clock.t);
export const useClockPlaying = (clock) => useSyncExternalStore(clock.subscribe, () => clock.playing);
