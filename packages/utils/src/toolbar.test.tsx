import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it, vi } from 'vitest';
import { findToolbarItemElement } from './toolbar';

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;

describe('findToolbarItemElement', () => {
  it('escapes special characters in toolbar item IDs and scopes lookups to root/container', () => {
    const quoteId = 'toolbar"item]';
    const slashId = 'toolbar\\item';
    const wrapper = doc.createElement('div');

    const containerA = doc.createElement('div');
    containerA.setAttribute('q:container', 'resumed');
    const rootA = doc.createElement('div');
    rootA.setAttribute('data-leve-toolbar', '');
    const btnA = doc.createElement('button');
    btnA.setAttribute('data-leve-toolbar-item', quoteId);
    btnA.textContent = 'A';
    rootA.appendChild(btnA);
    containerA.appendChild(rootA);

    const containerB = doc.createElement('div');
    containerB.setAttribute('q:container', 'resumed');
    const rootB = doc.createElement('div');
    rootB.setAttribute('data-leve-toolbar', '');
    const btnB = doc.createElement('button');
    btnB.setAttribute('data-leve-toolbar-item', quoteId);
    btnB.textContent = 'B';
    const btnBSlash = doc.createElement('button');
    btnBSlash.setAttribute('data-leve-toolbar-item', slashId);
    btnBSlash.textContent = 'B-slash';
    rootB.appendChild(btnB);
    rootB.appendChild(btnBSlash);
    containerB.appendChild(rootB);

    wrapper.appendChild(containerA);
    wrapper.appendChild(containerB);
    doc.body.appendChild(wrapper);

    try {
      expect(findToolbarItemElement(quoteId, rootB)?.textContent).toBe('B');
      expect(findToolbarItemElement(quoteId, rootA)?.textContent).toBe('A');
      expect(findToolbarItemElement(slashId, rootB)?.textContent).toBe('B-slash');
      expect(findToolbarItemElement('missing"\\id', rootB)).toBeNull();

      // Verify combined quotes, backslashes, and newlines are escaped in the selector passed to querySelector
      // (Domino's selector engine mishandles \" and \\ together in one attribute value)
      const spy = vi.spyOn(rootB, 'querySelector');
      findToolbarItemElement('a"b\\c\nd', rootB);
      expect(spy).toHaveBeenCalledWith('[data-leve-toolbar-item="a\\"b\\\\c\\a d"]');
      spy.mockRestore();
    } finally {
      wrapper.remove();
    }
  });
});
