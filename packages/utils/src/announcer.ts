import { isBrowser } from './env';

/**
 * スクリーンリーダーへの通知の優先度（politeness）。
 *
 * - `'polite'`: 現在の読み上げが終わった後に通知（デフォルト）
 * - `'assertive'`: 現在の読み上げを中断して直ちに通知
 */
export type AnnouncePoliteness = 'polite' | 'assertive';

/**
 * `announce` 関数のオプション。
 */
export interface AnnounceOptions {
  /**
   * 通知の優先度（politeness）。
   *
   * @default 'polite'
   */
  politeness?: AnnouncePoliteness;

  /**
   * ライブリージョン内にメッセージ要素が保持される時間（ミリ秒）。
   *
   * @default 7000
   */
  timeout?: number;
}

const DEFAULT_TIMEOUT = 7000;
const INITIAL_DELAY = 100;

// スクリーンリーダー専用テキストを視覚的に非表示にするための最小限のインラインスタイル
// （.agents/rules/component-architecture.md の例外規定に準拠）
const VISUALLY_HIDDEN_STYLE =
  'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;';

interface PendingTimer {
  id: ReturnType<typeof setTimeout>;
  politeness: AnnouncePoliteness;
}

interface AnnouncerStore {
  container: HTMLElement | null;
  politeRegion: HTMLElement | null;
  assertiveRegion: HTMLElement | null;
  pendingTimers: Set<PendingTimer>;
}

const ANNOUNCER_KEY = Symbol.for('leve-ui.announcer.v1');

function getStore(): AnnouncerStore {
  const g = globalThis as Record<PropertyKey, unknown>;
  let store = g[ANNOUNCER_KEY] as AnnouncerStore | undefined;
  if (!store) {
    store = {
      container: null,
      politeRegion: null,
      assertiveRegion: null,
      pendingTimers: new Set<PendingTimer>(),
    };
    g[ANNOUNCER_KEY] = store;
  }
  return store;
}

/**
 * ライブリージョンのコンテナおよび polite / assertive リージョンを取得または作成します。
 *
 * @returns 今回の呼び出しでコンテナが新規作成された場合は `true`、既存のものを再利用した場合は `false`
 */
function ensureContainer(store: AnnouncerStore): boolean {
  if (store.container && document.body.contains(store.container)) {
    return false;
  }

  // 外部要因などでコンテナが DOM から削除されていた場合は、残っているタイマーをリセット
  if (store.container && !document.body.contains(store.container)) {
    clearAnnouncer();
    store.container = null;
    store.politeRegion = null;
    store.assertiveRegion = null;
  }

  // DOM 内に既存のコンテナが存在するか確認
  const existing = document.body.querySelector<HTMLElement>('[data-leve-announcer]');
  if (existing) {
    const existingPolite = existing.querySelector<HTMLElement>(
      '[data-leve-announcer-region="polite"]',
    );
    const existingAssertive = existing.querySelector<HTMLElement>(
      '[data-leve-announcer-region="assertive"]',
    );
    if (existingPolite && existingAssertive) {
      store.container = existing;
      store.politeRegion = existingPolite;
      store.assertiveRegion = existingAssertive;
      return false;
    }
  }

  const container = document.createElement('div');
  container.setAttribute('data-leve-announcer', '');
  container.setAttribute('style', VISUALLY_HIDDEN_STYLE);

  const politeRegion = document.createElement('div');
  politeRegion.setAttribute('data-leve-announcer-region', 'polite');
  politeRegion.setAttribute('aria-live', 'polite');
  politeRegion.setAttribute('aria-relevant', 'additions');
  politeRegion.setAttribute('aria-atomic', 'false');
  politeRegion.setAttribute('role', 'log');

  const assertiveRegion = document.createElement('div');
  assertiveRegion.setAttribute('data-leve-announcer-region', 'assertive');
  assertiveRegion.setAttribute('aria-live', 'assertive');
  assertiveRegion.setAttribute('aria-relevant', 'additions');
  assertiveRegion.setAttribute('aria-atomic', 'false');
  assertiveRegion.setAttribute('role', 'log');

  container.appendChild(politeRegion);
  container.appendChild(assertiveRegion);
  document.body.appendChild(container);

  store.container = container;
  store.politeRegion = politeRegion;
  store.assertiveRegion = assertiveRegion;

  return true;
}

/**
 * リージョンにメッセージノードを追加し、指定時間経過後に削除するタイマーをセットします。
 */
function appendMessage(
  store: AnnouncerStore,
  region: HTMLElement,
  message: string,
  politeness: AnnouncePoliteness,
  timeout: number,
): void {
  const node = document.createElement('div');
  node.textContent = message;
  region.appendChild(node);

  let removeTimer: PendingTimer | null = null;
  const timerId = setTimeout(() => {
    if (removeTimer) {
      store.pendingTimers.delete(removeTimer);
    }
    if (node.parentNode === region) {
      region.removeChild(node);
    }
  }, timeout);

  removeTimer = { id: timerId, politeness };
  store.pendingTimers.add(removeTimer);
}

/**
 * スクリーンリーダー向けにメッセージを通知します。
 *
 * @param message 通知するメッセージ文字列（空文字や空白のみの場合は無視されます）
 * @param options 通知オプション（politeness、timeout）
 */
export const announce = (message: string, options?: AnnounceOptions): void => {
  if (!isBrowser) {
    return;
  }

  if (!message || message.trim().length === 0) {
    return;
  }

  const politeness = options?.politeness ?? 'polite';
  const timeout = options?.timeout ?? DEFAULT_TIMEOUT;

  const store = getStore();
  const justCreated = ensureContainer(store);
  const region = politeness === 'assertive' ? store.assertiveRegion : store.politeRegion;
  if (!region) {
    return;
  }

  if (justCreated) {
    let appendTimer: PendingTimer | null = null;
    const timerId = setTimeout(() => {
      if (appendTimer) {
        store.pendingTimers.delete(appendTimer);
      }
      appendMessage(store, region, message, politeness, timeout);
    }, INITIAL_DELAY);

    appendTimer = { id: timerId, politeness };
    store.pendingTimers.add(appendTimer);
  } else {
    appendMessage(store, region, message, politeness, timeout);
  }
};

/**
 * ライブリージョン内のメッセージ要素を消去し、保留中のタイマーをキャンセルします。
 *
 * @param politeness 消去対象の優先度。省略時はすべてのリージョンを消去します。
 */
export const clearAnnouncer = (politeness?: AnnouncePoliteness): void => {
  if (!isBrowser) {
    return;
  }

  const store = getStore();
  for (const entry of Array.from(store.pendingTimers)) {
    if (!politeness || entry.politeness === politeness) {
      clearTimeout(entry.id);
      store.pendingTimers.delete(entry);
    }
  }

  if (!politeness || politeness === 'polite') {
    if (store.politeRegion) {
      store.politeRegion.textContent = '';
    }
  }

  if (!politeness || politeness === 'assertive') {
    if (store.assertiveRegion) {
      store.assertiveRegion.textContent = '';
    }
  }
};

/**
 * ライブリージョンのコンテナを DOM から削除し、すべてのタイマーと参照を破棄します。
 * テストのクリーンアップやティアダウンで使用します。
 */
export const destroyAnnouncer = (): void => {
  if (!isBrowser) {
    return;
  }

  clearAnnouncer();

  const store = getStore();
  if (store.container) {
    if (typeof store.container.remove === 'function') {
      store.container.remove();
    } else {
      store.container.parentNode?.removeChild(store.container);
    }
    store.container = null;
  }
  store.politeRegion = null;
  store.assertiveRegion = null;
};
