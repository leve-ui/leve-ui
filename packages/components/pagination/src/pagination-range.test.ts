import { describe, expect, it } from 'vitest';
import { getPaginationRange, type PaginationRangeItem } from './pagination-range';

function compact(items: PaginationRangeItem[]): Array<number | string> {
  return items.map((item) => (item.type === 'page' ? item.value : item.key));
}

describe('getPaginationRange', () => {
  it('returns all pages without ellipses when totalPages fits within the threshold', () => {
    expect(compact(getPaginationRange({ page: 1, totalPages: 1 }))).toEqual([1]);
    // Default threshold: boundary(1)*2 + sibling(1)*2 + 3 = 7
    expect(compact(getPaginationRange({ page: 4, totalPages: 7 }))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    // At 8 pages, ellipses begin appearing
    expect(compact(getPaginationRange({ page: 4, totalPages: 8 }))).toEqual([
      1,
      2,
      3,
      4,
      5,
      'end-ellipsis',
      8,
    ]);
  });

  it('shows right-only, both, and left-only ellipses across start, middle, and end pages', () => {
    expect(compact(getPaginationRange({ page: 1, totalPages: 10 }))).toEqual([
      1,
      2,
      3,
      4,
      5,
      'end-ellipsis',
      10,
    ]);
    expect(compact(getPaginationRange({ page: 4, totalPages: 10 }))).toEqual([
      1,
      2,
      3,
      4,
      5,
      'end-ellipsis',
      10,
    ]);
    expect(compact(getPaginationRange({ page: 5, totalPages: 10 }))).toEqual([
      1,
      'start-ellipsis',
      4,
      5,
      6,
      'end-ellipsis',
      10,
    ]);
    expect(compact(getPaginationRange({ page: 7, totalPages: 10 }))).toEqual([
      1,
      'start-ellipsis',
      6,
      7,
      8,
      9,
      10,
    ]);
    expect(compact(getPaginationRange({ page: 10, totalPages: 10 }))).toEqual([
      1,
      'start-ellipsis',
      6,
      7,
      8,
      9,
      10,
    ]);
  });

  it('supports custom siblingCount and boundaryCount values', () => {
    expect(
      compact(getPaginationRange({ page: 6, totalPages: 12, siblingCount: 0, boundaryCount: 1 })),
    ).toEqual([1, 'start-ellipsis', 6, 'end-ellipsis', 12]);

    expect(
      compact(getPaginationRange({ page: 10, totalPages: 20, siblingCount: 2, boundaryCount: 2 })),
    ).toEqual([1, 2, 'start-ellipsis', 8, 9, 10, 11, 12, 'end-ellipsis', 19, 20]);

    expect(
      compact(getPaginationRange({ page: 1, totalPages: 20, siblingCount: 1, boundaryCount: 3 })),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 'end-ellipsis', 18, 19, 20]);
  });

  it('handles boundaryCount=0 cleanly for start, middle, end, full window, and siblingCount=0', () => {
    expect(
      compact(getPaginationRange({ page: 1, totalPages: 3, siblingCount: 1, boundaryCount: 0 })),
    ).toEqual([1, 2, 3]);

    expect(
      compact(getPaginationRange({ page: 1, totalPages: 10, siblingCount: 1, boundaryCount: 0 })),
    ).toEqual([1, 2, 3, 'end-ellipsis']);

    expect(
      compact(getPaginationRange({ page: 5, totalPages: 10, siblingCount: 1, boundaryCount: 0 })),
    ).toEqual(['start-ellipsis', 4, 5, 6, 'end-ellipsis']);

    expect(
      compact(getPaginationRange({ page: 10, totalPages: 10, siblingCount: 1, boundaryCount: 0 })),
    ).toEqual(['start-ellipsis', 8, 9, 10]);

    expect(
      compact(getPaginationRange({ page: 4, totalPages: 10, siblingCount: 0, boundaryCount: 0 })),
    ).toEqual(['start-ellipsis', 4, 'end-ellipsis']);
  });

  it('defensively clamps invalid, negative, zero, NaN, and fractional inputs', () => {
    expect(compact(getPaginationRange({ page: 0, totalPages: 0 }))).toEqual([1]);
    expect(compact(getPaginationRange({ page: Number.NaN, totalPages: Number.NaN }))).toEqual([1]);
    expect(compact(getPaginationRange({ page: -5, totalPages: 10 }))).toEqual([
      1,
      2,
      3,
      4,
      5,
      'end-ellipsis',
      10,
    ]);
    expect(compact(getPaginationRange({ page: 99, totalPages: 10 }))).toEqual([
      1,
      'start-ellipsis',
      6,
      7,
      8,
      9,
      10,
    ]);
    expect(
      compact(
        getPaginationRange({ page: 5.9, totalPages: 10.7, siblingCount: -2, boundaryCount: -1 }),
      ),
    ).toEqual(['start-ellipsis', 5, 'end-ellipsis']);
  });
});
