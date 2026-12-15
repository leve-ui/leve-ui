export interface BrowserTimerStubHost {
  useFakeTimers(): unknown;
  useRealTimers(): unknown;
  stubGlobal(name: string, value: unknown): unknown;
  unstubAllGlobals(): unknown;
}

export interface BrowserTimersHandle {
  scheduledIds: number[];
  clearedIds: number[];
  cleanup(): void;
}

export function installBrowserTimers(vi: BrowserTimerStubHost): BrowserTimersHandle;
