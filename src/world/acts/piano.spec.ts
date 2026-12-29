import { BENCH } from '../../app/domain/journey';
import { seat, turned } from './piano';

describe('at the piano', () => {
  it('never turns his back to the keys, even when the visitor goes back', () => {
    for (let x = 0; x < 25; x += 0.05) if (seat(x) > 0) expect(turned(x, -1), `at ${x.toFixed(2)}`).toBe(1);
  });

  it('turns to walk back once he is out of the bench', () => {
    expect(seat(BENCH.from)).toBeGreaterThan(0.5);
    expect(turned(BENCH.from - 1.5, -1)).toBe(-1);
    expect(turned(BENCH.to + 1.6, -1)).toBe(-1);
  });
});
