import {
  NAMES,
  QuestionSource,
  STORIES,
  StoryKind,
  generateQuestion,
  levelInfo,
  renderStory,
  seededRng,
  storyText,
} from '../src/engine';
import { Frame, buildLesson } from '../src/lessons';

const KINDS: StoryKind[] = ['add', 'sub', 'mul', 'div'];
const STORY_LEVELS: Record<StoryKind, number> = { add: 7, sub: 8, mul: 12, div: 13 };

/** Every value a story can be filled with, for each kind. */
function allValues(kind: StoryKind): Record<string, number>[] {
  const out: Record<string, number>[] = [];
  for (let x = 1; x <= 9; x += 1) {
    for (let y = 1; y <= 9; y += 1) {
      if (kind === 'add') out.push({ a: x, b: y });
      if (kind === 'sub' && y <= x && x >= 2) out.push({ a: x, b: y });
      if (kind === 'mul' && x >= 2) out.push({ a: x, b: y });
      if (kind === 'div' && x >= 2) out.push({ t: x * y, d: x });
    }
  }
  return out;
}

describe('story templates', () => {
  it.each(KINDS)('%s has 50 different templates', (kind) => {
    const templates = STORIES[kind];
    expect(templates).toHaveLength(50);
    const keys = templates.map((t) => `${t.text}|${t.item.join('/')}|${(t.group ?? []).join('/')}`);
    expect(new Set(keys).size).toBe(50);
  });

  it('has invented character names only, all different', () => {
    expect(NAMES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(NAMES).size).toBe(NAMES.length);
  });

  it('does not use Milo, the mascot of another monkey math series', () => {
    expect(NAMES).not.toContain('Milo');
    expect(NAMES).toContain('Oban');
    for (const kind of KINDS) {
      for (const t of STORIES[kind]) {
        expect(t.text).not.toMatch(/milo/i);
      }
    }
  });

  it.each(KINDS)('%s templates mention both numbers', (kind) => {
    const needs = kind === 'div' ? [/\{t_item\}/, /\{d(_group)?\}/] : kind === 'mul' ? [/\{a_group\}/, /\{b_item\}/] : [/\{a_item\}/, /\{b_item\}/];
    for (const t of STORIES[kind]) {
      for (const re of needs) {
        expect(t.text).toMatch(re);
      }
      if (kind === 'mul' || kind === 'div') {
        expect(t.group).toBeDefined();
      }
    }
  });

  it.each(KINDS)('%s templates render cleanly for every number', (kind) => {
    for (const t of STORIES[kind]) {
      for (const values of allValues(kind)) {
        const parts = renderStory(t, values, 'Oban', 'Coco');
        const text = storyText(parts);
        expect(text).not.toMatch(/[{}]|undefined|NaN/);
        // Speech: no symbols the voice would read badly.
        expect(text).not.toMatch(/[+×÷=_*/-]/);
        expect(text.trim().endsWith('?')).toBe(true);
        expect(text).not.toMatch(/ {2}/);
        // Each number part is a real number from the values.
        const numbers = parts.filter((p) => p.number).map((p) => Number(p.text));
        expect(numbers.every((n) => Object.values(values).includes(n))).toBe(true);
      }
    }
  });

  it.each(KINDS)('%s uses the singular noun after 1 and the plural otherwise', (kind) => {
    const startsWithWord = (text: string, word: string) => new RegExp(`^ ${word}(?![a-z])`).test(text);
    for (const t of STORIES[kind]) {
      const nouns = [t.item, t.group ?? ['group', 'groups']];
      for (const values of allValues(kind)) {
        const parts = renderStory(t, values, 'Oban', 'Coco');
        parts.forEach((p, i) => {
          const next = parts[i + 1];
          if (!p.number || !next) {
            return;
          }
          // Prefer the longest noun, so "pencil cases" is not read as "pencil".
          const matches = nouns
            .flatMap((forms) => forms.map((word) => ({ forms, word })))
            .filter(({ word }) => startsWithWord(next.text, word))
            .sort((x, y) => y.word.length - x.word.length);
          const forms = matches[0]?.forms;
          if (!forms) {
            return; // a bare number, like "bags of 3"
          }
          const expected = Number(p.text) === 1 ? forms[0] : forms[1];
          expect(`${p.text}${next.text.slice(0, expected.length + 2)}`).toMatch(
            new RegExp(`^${p.text} ${expected}(?![a-z])`),
          );
        });
      }
    }
  });

  it('highlights the numbers as separate parts', () => {
    const parts = renderStory(STORIES.add[0]!, { a: 3, b: 1 }, 'Oban', 'Coco');
    expect(storyText(parts)).toBe(
      'Oban picks 3 bananas from a tree. Then Oban picks 1 banana more. How many bananas does Oban have now?',
    );
    expect(parts.filter((p) => p.number).map((p) => p.text)).toEqual(['3', '1']);
  });

  it('fills friend and bare numbers', () => {
    const div = STORIES.div.find((t) => t.text.includes(' {d} '))!;
    const text = storyText(renderStory(div, { t: 12, d: 3 }, 'Oban', 'Coco'));
    expect(text).toContain('12');
    expect(text).toContain(' 3 ');
    const withFriend = STORIES.add[1]!;
    expect(storyText(renderStory(withFriend, { a: 2, b: 2 }, 'Oban', 'Coco'))).toContain('Coco gives Oban 2 coconuts');
  });

  it('rejects unknown placeholders', () => {
    expect(() => renderStory({ text: '{zz} and {a_thing}?', item: ['x', 'xs'] }, { a: 1 }, 'A', 'B')).toThrow(
      'Unknown placeholder',
    );
  });
});

describe('story levels', () => {
  it('have story titles', () => {
    expect(levelInfo(7).title).toBe('Adding stories');
    expect(levelInfo(8).title).toBe('Taking away stories');
    expect(levelInfo(12).title).toBe('Multiplying stories');
    expect(levelInfo(13).title).toBe('Sharing stories');
  });

  it.each(KINDS)('the %s story level asks correct whole-number questions', (kind) => {
    const level = STORY_LEVELS[kind];
    const rng = seededRng(level);
    const templatesSeen = new Set<string>();
    for (let i = 0; i < 2000; i += 1) {
      const q = generateQuestion(level, rng);
      expect(q.op).toBe(kind);
      expect(q.story).toBeDefined();
      expect(q.prompt).toBe(storyText(q.story!));
      expect(q.spoken).toBe(q.prompt);
      templatesSeen.add(q.prompt.replace(/\d+/g, '#').replace(new RegExp(NAMES.join('|'), 'g'), 'N'));
      const [x, y] = q.operands as [number, number];
      const answer = q.answer as number;
      expect(Number.isInteger(answer)).toBe(true);
      expect(answer).toBeGreaterThanOrEqual(0);
      if (kind === 'add') {
        expect([x, y].every((n) => n >= 1 && n <= 9)).toBe(true);
        expect(answer).toBe(x + y);
        expect(q.key).toBe(`add:${x}+${y}`);
      } else if (kind === 'sub') {
        expect(x).toBeLessThanOrEqual(9);
        expect(y).toBeGreaterThanOrEqual(1);
        expect(y).toBeLessThanOrEqual(x);
        expect(answer).toBe(x - y);
        expect(q.key).toBe(`sub:${x}-${y}`);
      } else if (kind === 'mul') {
        expect(x).toBeGreaterThanOrEqual(2);
        expect(Math.max(x, y)).toBeLessThanOrEqual(9);
        expect(answer).toBe(x * y);
        expect(q.key).toBe(`mul:${x}x${y}`);
      } else {
        expect(y).toBeGreaterThanOrEqual(2);
        expect(y).toBeLessThanOrEqual(9);
        expect(x % y).toBe(0);
        expect(answer).toBe(x / y);
        expect(answer).toBeLessThanOrEqual(9);
        expect(q.key).toBe(`div:${x}/${y}`);
      }
    }
    // Most templates show up, so the stories really vary.
    expect(templatesSeen.size).toBeGreaterThan(40);
  });

  it('never repeats the same problem back to back', () => {
    const source = new QuestionSource(7, seededRng(3));
    let last = source.next();
    for (let i = 0; i < 300; i += 1) {
      source.record(last, true);
      const q = source.next();
      expect(q.key).not.toBe(last.key);
      last = q;
    }
  });
});

describe('story lessons', () => {
  function lessonFor(level: number, seed = 1): { frames: Frame[]; prompt: string } {
    const q = generateQuestion(level, seededRng(seed));
    return { frames: buildLesson(q), prompt: q.prompt };
  }

  it.each([7, 8, 12, 13])('level %i re-reads the story with highlighted numbers first', (level) => {
    const { frames, prompt } = lessonFor(level);
    const first = frames[0] as Frame;
    expect(first.visual.kind).toBe('story');
    expect(first.say).toBe(`Let's read it again. ${prompt}`);
    expect(first.visual.kind === 'story' && first.visual.parts.some((p) => p.number)).toBe(true);
    expect((frames[1] as Frame).say).toMatch(/^The story asks: what is \d+ (plus|minus|times|divided by) \d+\?$/);
  });

  it.each([7, 8])('level %i then teaches with single bananas', (level) => {
    for (let seed = 1; seed < 40; seed += 1) {
      const { frames } = lessonFor(level, seed);
      const banana = frames.find((f) => f.visual.kind === 'bananas');
      expect(banana).toBeDefined();
      expect(banana?.visual.kind === 'bananas' && banana.visual.groups.every((g) => g.bunches === 0)).toBe(true);
    }
  });

  it('level 12 counts up by the larger number', () => {
    const { frames } = lessonFor(12);
    const hops = frames.filter((f) => f.visual.kind === 'hops');
    expect(hops.length).toBeGreaterThan(0);
    expect(hops.every((f) => f.visual.kind === 'hops' && f.visual.direction === 'up')).toBe(true);
  });

  it('level 13 counts backwards by the divisor', () => {
    const { frames } = lessonFor(13);
    const hops = frames.filter((f) => f.visual.kind === 'hops');
    expect(hops.length).toBeGreaterThan(0);
    expect(hops.every((f) => f.visual.kind === 'hops' && f.visual.direction === 'down')).toBe(true);
  });

  it('non-story levels have no story frame', () => {
    for (const level of [1, 4, 9, 10, 11, 14, 16, 21]) {
      expect(buildLesson(generateQuestion(level, seededRng(2)))[0]?.visual.kind).not.toBe('story');
    }
  });

  it('the moved levels keep their lessons', () => {
    expect(buildLesson({ ...generateQuestion(10, seededRng(1)), operands: [3, 7], answer: 21 }).some((f) => f.visual.kind === 'hops')).toBe(true);
    expect(buildLesson({ ...generateQuestion(16, seededRng(1)), operands: [14, 5], answer: 70 }).map((f) => f.text)).toContain('7 × 10');
    expect(buildLesson(generateQuestion(14, seededRng(1)))[0]?.visual.kind).toBe('tree');
    expect(buildLesson(generateQuestion(9, seededRng(1))).every((f) => f.visual.kind === 'hops')).toBe(true);
  });
});
