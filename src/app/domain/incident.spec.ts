import { BROKEN, CAUSE, STARTS, advance, approve, begin, lookAgain, trouble } from './incident';

describe('the Incident', () => {
  it.each(STARTS)('finds the same cause when it begins at "%s"', (start) => {
    let it = begin(start);
    while (it.stage === 'tracing') it = advance(it);
    expect(it.route.at(-1)).toBe(CAUSE);
    expect(it.stage).toBe('found');
    expect(approve(it).stage).toBe('fixed');
  });
  it('fixes nothing before a person approves', () => {
    expect(approve(BROKEN)).toBe(BROKEN);
    expect(approve(begin('lento')).stage).toBe('tracing');
    expect(advance({ ...begin('lento'), stage: 'found' }).stage).toBe('found');
  });
  it('can look again as many times as asked', () => {
    let it = begin('lento');
    for (let n = 1; n < 4; n++) { while (it.stage === 'tracing') it = advance(it); it = lookAgain(it); expect(it.asked).toBe(n); }
  });
  it('is out of tune until the end', () => { expect(trouble(BROKEN)).toBe(1); expect(trouble({ ...BROKEN, stage: 'fixed' })).toBe(0); });
});
