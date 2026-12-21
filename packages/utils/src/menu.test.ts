import { createDOM } from '@builder.io/qwik/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { getEdgeMenuItem, getMenuItems, MENU_ITEM_SELECTOR, moveMenuFocus } from './menu';

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;

let currentActiveElement: HTMLElement | null = null;
Object.defineProperty(doc, 'activeElement', {
  get: () => currentActiveElement,
  set: (el: HTMLElement | null) => {
    currentActiveElement = el;
  },
  configurable: true,
});

const originalCreateElement = doc.createElement.bind(doc);
doc.createElement = <K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  options?: ElementCreationOptions,
): HTMLElementTagNameMap[K] => {
  const el = originalCreateElement(tagName, options);
  Object.defineProperty(el, 'focus', {
    value: () => {
      currentActiveElement = el as HTMLElement;
    },
    writable: true,
    configurable: true,
  });
  return el as HTMLElementTagNameMap[K];
};

function makeMenuItem(
  role: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio',
  label: string,
  options?: { disabled?: boolean; textValue?: string },
) {
  const item = doc.createElement('div');
  item.setAttribute('role', role);
  item.tabIndex = -1;
  item.textContent = label;
  if (options?.disabled) {
    item.setAttribute('aria-disabled', 'true');
  }
  if (options?.textValue !== undefined) {
    item.setAttribute('data-text-value', options.textValue);
  }
  return item;
}

function makeMenuFixture() {
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');

  const cut = makeMenuItem('menuitem', 'Cut');
  const paste = makeMenuItem('menuitem', 'Paste', { disabled: true });
  const separator = doc.createElement('div');
  separator.setAttribute('role', 'separator');

  const group = doc.createElement('div');
  group.setAttribute('role', 'group');
  const label = doc.createElement('div');
  label.textContent = 'View';
  const grid = makeMenuItem('menuitemcheckbox', 'Show grid');
  const compact = makeMenuItem('menuitemradio', '🧰 Compact', { textValue: 'Compact' });

  const subMenu = doc.createElement('div');
  subMenu.setAttribute('role', 'menu');
  const subItem = makeMenuItem('menuitem', 'Email');
  subMenu.appendChild(subItem);

  group.appendChild(label);
  group.appendChild(grid);
  group.appendChild(compact);

  menu.appendChild(cut);
  menu.appendChild(paste);
  menu.appendChild(separator);
  menu.appendChild(group);
  menu.appendChild(subMenu);

  doc.body.appendChild(menu);
  return { menu, cut, paste, grid, compact, subItem };
}

function dispatchKey(target: HTMLElement, key: string) {
  const event = doc.createEvent('Event') as unknown as KeyboardEvent;
  event.initEvent('keydown', true, true);
  Object.defineProperty(event, 'key', { value: key });
  Object.defineProperty(event, 'target', { value: target });
  Object.defineProperty(event, 'shiftKey', { value: false });
  Object.defineProperty(event, 'ctrlKey', { value: false });
  Object.defineProperty(event, 'metaKey', { value: false });
  Object.defineProperty(event, 'altKey', { value: false });
  Object.defineProperty(event, 'isComposing', { value: false });
  return event;
}

describe('menu helpers', () => {
  afterEach(() => {
    doc.body.innerHTML = '';
    currentActiveElement = null;
  });

  it('exports MENU_ITEM_SELECTOR covering all APG menu item roles', () => {
    const { cut, grid, compact } = makeMenuFixture();
    expect(cut.matches(MENU_ITEM_SELECTOR)).toBe(true);
    expect(grid.matches(MENU_ITEM_SELECTOR)).toBe(true);
    expect(compact.matches(MENU_ITEM_SELECTOR)).toBe(true);
  });

  it('getMenuItems returns direct menu items in DOM order and excludes nested submenu items', () => {
    const { menu, cut, paste, grid, compact, subItem } = makeMenuFixture();
    const items = getMenuItems(menu);
    expect(items).toEqual([cut, paste, grid, compact]);
    expect(items).not.toContain(subItem);
  });

  it('getEdgeMenuItem returns first and last enabled items skipping disabled and nested items', () => {
    const emptyMenu = doc.createElement('div');
    emptyMenu.setAttribute('role', 'menu');
    expect(getEdgeMenuItem(emptyMenu, 'first')).toBeNull();
    expect(getEdgeMenuItem(emptyMenu, 'last')).toBeNull();

    const allDisabled = doc.createElement('div');
    allDisabled.setAttribute('role', 'menu');
    allDisabled.appendChild(makeMenuItem('menuitem', 'One', { disabled: true }));
    allDisabled.appendChild(makeMenuItem('menuitem', 'Two', { disabled: true }));
    expect(getEdgeMenuItem(allDisabled, 'first')).toBeNull();
    expect(getEdgeMenuItem(allDisabled, 'last')).toBeNull();

    const menu = doc.createElement('div');
    menu.setAttribute('role', 'menu');
    const firstDisabled = makeMenuItem('menuitem', 'Disabled First', { disabled: true });
    const firstEnabled = makeMenuItem('menuitem', 'Open');
    const lastEnabled = makeMenuItem('menuitemcheckbox', 'Save');
    const lastDisabled = makeMenuItem('menuitemradio', 'Disabled Last', { disabled: true });
    const sub = doc.createElement('div');
    sub.setAttribute('role', 'menu');
    sub.appendChild(makeMenuItem('menuitem', 'Nested'));
    menu.appendChild(firstDisabled);
    menu.appendChild(firstEnabled);
    menu.appendChild(lastEnabled);
    menu.appendChild(lastDisabled);
    menu.appendChild(sub);

    expect(getEdgeMenuItem(menu, 'first')).toBe(firstEnabled);
    expect(getEdgeMenuItem(menu, 'last')).toBe(lastEnabled);
  });

  it('moveMenuFocus navigates vertically skipping disabled items and respects loop option', () => {
    const { menu, cut, grid, compact } = makeMenuFixture();

    cut.focus();
    const down1 = dispatchKey(cut, 'ArrowDown');
    expect(moveMenuFocus(down1, menu)).toBe(grid);
    expect(down1.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(grid);

    const endEvent = dispatchKey(grid, 'End');
    expect(moveMenuFocus(endEvent, menu)).toBe(compact);
    expect(endEvent.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(compact);

    // Without loop, ArrowDown at the end stops
    const stopEvent = dispatchKey(compact, 'ArrowDown');
    expect(moveMenuFocus(stopEvent, menu)).toBeNull();

    // With loop: true, ArrowDown wraps to first enabled item
    const wrapDown = dispatchKey(compact, 'ArrowDown');
    expect(moveMenuFocus(wrapDown, menu, { loop: true })).toBe(cut);
    expect(wrapDown.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(cut);

    // With loop: true, ArrowUp wraps to last enabled item
    const wrapUp = dispatchKey(cut, 'ArrowUp');
    expect(moveMenuFocus(wrapUp, menu, { loop: true })).toBe(compact);
    expect(wrapUp.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(compact);

    const homeEvent = dispatchKey(compact, 'Home');
    expect(moveMenuFocus(homeEvent, menu)).toBe(cut);
    expect(homeEvent.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(cut);
  });

  it('moveMenuFocus uses typeahead with data-text-value fallback to textContent and skips disabled items', () => {
    const { menu, cut, grid, compact } = makeMenuFixture();

    // 'c' matches "Cut" from "Compact" -> jumps to Cut
    compact.focus();
    const matchCut = dispatchKey(compact, 'c');
    expect(moveMenuFocus(matchCut, menu)).toBe(cut);
    expect(matchCut.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(cut);

    // Wait: next 'c' cycles to "Compact" using data-text-value (ignoring leading emoji)
    const matchCompact = dispatchKey(cut, 'c');
    expect(moveMenuFocus(matchCompact, menu)).toBe(compact);
    expect(matchCompact.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(compact);

    // 'p' must NOT focus disabled "Paste"
    const matchDisabled = dispatchKey(compact, 'p');
    expect(moveMenuFocus(matchDisabled, menu)).toBeNull();
    expect(doc.activeElement).toBe(compact);

    // Fresh menu tests textContent matching cleanly
    const fresh = makeMenuFixture();
    fresh.cut.focus();
    const matchGrid = dispatchKey(fresh.cut, 's');
    expect(moveMenuFocus(matchGrid, fresh.menu)).toBe(fresh.grid);
    expect(matchGrid.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(fresh.grid);
    expect(grid.textContent).toBe('Show grid');
  });
});
