import { beforeEach, describe, expect, it } from 'vitest';
import { validateCartAnchorSelector } from '../validate-cart-anchor-selector';

describe('validateCartAnchorSelector', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    root = document.createElement('div');
    root.innerHTML = `
      <div class="cart-item"><div class="cart-item__details"></div></div>
      <div class="cart-item"><div class="cart-item__details"></div></div>
    `;
  });

  it('rejects a blank selector as invalid', () => {
    expect(validateCartAnchorSelector('   ', root)).toEqual({ status: 'invalid-syntax' });
  });

  it('reports malformed CSS as invalid instead of throwing', () => {
    expect(validateCartAnchorSelector('.cart-item[', root)).toEqual({ status: 'invalid-syntax' });
  });

  it('reports a well-formed selector with no match as not found', () => {
    expect(validateCartAnchorSelector('.line-item', root)).toEqual({ status: 'not-found' });
  });

  it('counts every match, trimming surrounding whitespace', () => {
    expect(validateCartAnchorSelector('  .cart-item__details ', root)).toEqual({
      status: 'found',
      count: 2,
    });
  });

  it('only searches inside the given root', () => {
    const outside = document.createElement('div');
    outside.className = 'outside-anchor';
    document.body.appendChild(outside);

    expect(validateCartAnchorSelector('.outside-anchor', root)).toEqual({ status: 'not-found' });
    outside.remove();
  });
});
