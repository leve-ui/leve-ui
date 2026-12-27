import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { escapeCssAttrValue, getDirection, getElementByIdInContainer, isRtl } from './dom';

const { screen } = await createDOM();
const doc = screen.ownerDocument as unknown as Document;

describe('getElementByIdInContainer', () => {
  it('同じ id が複数のコンテナにあるとき、from と同じコンテナの要素を返す', () => {
    const page = doc.createElement('div');
    page.innerHTML = `
      <div q:container="resumed" id="first"><button id="trigger">1</button><div class="from-1"></div></div>
      <div q:container="resumed" id="second"><button id="trigger">2</button><div class="from-2"></div></div>
    `;
    doc.body.appendChild(page);
    const from = page.querySelector('.from-2');
    if (!from) throw new Error('no element');
    expect(getElementByIdInContainer(from, 'trigger')?.textContent).toBe('2');
    page.remove();
  });

  it('コンテナの外では document から探し、引用符を含む id も扱える', () => {
    const page = doc.createElement('div');
    page.innerHTML = `<span id='a"b'>x</span><div class="from"></div>`;
    doc.body.appendChild(page);
    const from = page.querySelector('.from');
    if (!from) throw new Error('no element');
    expect(getElementByIdInContainer(from, 'a"b')?.textContent).toBe('x');
    expect(getElementByIdInContainer(from, 'missing')).toBeNull();
    page.remove();
  });

  it('escapes quotes, backslashes, and control newlines for attribute selectors', () => {
    expect(escapeCssAttrValue('plain-id')).toBe('plain-id');
    expect(escapeCssAttrValue('a"b\\c')).toBe('a\\"b\\\\c');
    expect(escapeCssAttrValue('a\nb\rc\fd')).toBe('a\\a b\\d c\\c d');

    const page = doc.createElement('div');
    const container1 = doc.createElement('div');
    container1.setAttribute('q:container', 'resumed');
    const otherTarget = doc.createElement('span');
    otherTarget.id = 'item"1';
    otherTarget.textContent = 'first';
    container1.appendChild(otherTarget);

    const container2 = doc.createElement('div');
    container2.setAttribute('q:container', 'resumed');
    const target = doc.createElement('span');
    target.id = 'item"1';
    target.textContent = 'second';
    const from = doc.createElement('div');
    container2.appendChild(target);
    container2.appendChild(from);
    page.appendChild(container1);
    page.appendChild(container2);
    doc.body.appendChild(page);
    try {
      expect(getElementByIdInContainer(from, 'item"1')?.textContent).toBe('second');
    } finally {
      page.remove();
    }
  });
});

describe('getDirection / isRtl', () => {
  it('既定は ltr を返し、祖先 [dir]（大文字小文字不問と入れ子の上書き）を解決する', () => {
    const page = doc.createElement('div');
    page.innerHTML = `
      <div class="plain"><span class="plain-child"></span></div>
      <div dir="rtl">
        <span class="rtl-child"></span>
        <div dir="ltr"><span class="nested-ltr"></span></div>
      </div>
      <div dir="RTL"><span class="upper-rtl"></span></div>
    `;
    doc.body.appendChild(page);
    try {
      const plain = page.querySelector('.plain-child');
      const rtlChild = page.querySelector('.rtl-child');
      const nestedLtr = page.querySelector('.nested-ltr');
      const upperRtl = page.querySelector('.upper-rtl');
      if (!plain || !rtlChild || !nestedLtr || !upperRtl) throw new Error('Expected elements');

      expect(getDirection(plain)).toBe('ltr');
      expect(isRtl(plain)).toBe(false);
      expect(getDirection(rtlChild)).toBe('rtl');
      expect(isRtl(rtlChild)).toBe(true);
      expect(getDirection(nestedLtr)).toBe('ltr');
      expect(isRtl(nestedLtr)).toBe(false);
      expect(getDirection(upperRtl)).toBe('rtl');
      expect(isRtl(upperRtl)).toBe(true);
    } finally {
      page.remove();
    }
  });

  it('window.getComputedStyle が使えるときは [dir] より優先して参照する', () => {
    const page = doc.createElement('div');
    page.innerHTML = `<div dir="ltr"><span class="target"></span></div>`;
    doc.body.appendChild(page);
    const target = page.querySelector('.target');
    if (!target) throw new Error('Expected element');
    const win = doc.defaultView as unknown as { getComputedStyle?: typeof window.getComputedStyle };
    const origGetComputedStyle = win.getComputedStyle;
    win.getComputedStyle = () => ({ direction: 'rtl' }) as CSSStyleDeclaration;
    try {
      expect(getDirection(target)).toBe('rtl');
      expect(isRtl(target)).toBe(true);
    } finally {
      if (origGetComputedStyle) {
        win.getComputedStyle = origGetComputedStyle;
      } else {
        delete win.getComputedStyle;
      }
      page.remove();
    }
  });
});
