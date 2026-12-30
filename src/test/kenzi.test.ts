import { describe, it, expect } from 'vitest';
import { canBuy, gardenUnlocked, gradeItem, level, marketRemaining, periodKey, remainingToGoal, savingsProgress, spentByKind, USERNAME_RE } from '@/lib/kenzi';

const lesson = { id: 'l1', period: null, reward: 50, questions: [{ q: 'a', options: ['x', 'y'], answer: 1, explanation: '' }, { q: 'b', options: ['x', 'y'], answer: 0, explanation: '' }] };
const daily = { ...lesson, id: 'd1', period: 'daily' as const, reward: 20 };
const day1 = new Date('2026-12-30T10:00:00Z');

describe('KENZI learning rules', () => {
  it('rewards a lesson only when every answer is right', () => {
    expect(gradeItem(lesson, [1, 0], [])).toEqual({ correct: true, reward: 50 });
    expect(gradeItem(lesson, [1, 1], [])).toEqual({ correct: false, reward: 0 });
    expect(gradeItem(lesson, [1], [])).toEqual({ correct: false, reward: 0 });
  });
  it('gives lesson points only once', () => {
    expect(gradeItem(lesson, [1, 0], ['l1@'])).toEqual({ correct: true, reward: 0 });
  });
  it('lets a daily challenge be earned again the next day, not twice the same day', () => {
    const done = [`d1@${periodKey('daily', day1)}`];
    expect(gradeItem(daily, [1, 0], done, day1).reward).toBe(0);
    expect(gradeItem(daily, [1, 0], done, new Date('2026-12-31T10:00:00Z')).reward).toBe(20);
  });
  it('keeps a weekly challenge in the same week from Sunday to Saturday', () => {
    expect(periodKey('weekly', new Date('2026-12-27T08:00:00Z'))).toBe(periodKey('weekly', new Date('2027-01-02T08:00:00Z')));
    expect(periodKey('weekly', new Date('2027-01-03T08:00:00Z'))).not.toBe(periodKey('weekly', new Date('2027-01-02T08:00:00Z')));
  });
  it('unlocks a new level every 100 points', () => { expect(level(0)).toBe(1); expect(level(100)).toBe(2); });
});
describe('KENZI savings rules', () => {
  it('a bike of 100 with 60 saved is 60 percent complete with 40 remaining', () => { expect(savingsProgress(60, 100)).toBe(60); expect(remainingToGoal(60, 100)).toBe(40); });
  it('never shows progress above 100 percent or a negative remainder', () => { expect(savingsProgress(120, 100)).toBe(100); expect(remainingToGoal(120, 100)).toBe(0); expect(savingsProgress(0, 0)).toBe(0); });
});
describe('KENZI small market rules', () => {
  const bought = [{ id: '1', productId: 'sandwich', price: 5 }, { id: '2', productId: 'candy', price: 3 }];
  it('deducts purchases from the daily play allowance', () => { expect(marketRemaining(20, bought)).toBe(12); });
  it('blocks a purchase that costs more than what is left', () => { expect(canBuy(12, 20, bought)).toBe(true); expect(canBuy(15, 20, bought)).toBe(false); });
  it('separates spending on needs from spending on wants', () => { expect(spentByKind(bought)).toEqual({ need: 5, want: 3 }); });
});
describe('KENZI garden and accounts', () => {
  it('opens garden items as points grow', () => { expect(gardenUnlocked(0).map(g => g.id)).toEqual(['tree']); expect(gardenUnlocked(100).map(g => g.id)).toEqual(['tree', 'flowers', 'bench']); });
  it('accepts usernames of 3 to 20 letters, digits or underscores', () => { expect(USERNAME_RE.test('noura_7')).toBe(true); expect(USERNAME_RE.test('نورا')).toBe(true); expect(USERNAME_RE.test('ab')).toBe(false); expect(USERNAME_RE.test('a b c')).toBe(false); });
});
