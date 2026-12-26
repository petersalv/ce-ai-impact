import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const pages = [
  'KeyFindings',
  'WorkStory',
  'ExposureStory',
  'ExposureMix',
  'Chapter04Europe',
  'ContextStory',
  'EconomicStory',
  'ClosingSection',
]
  .map((name) => read(`components/${name}.astro`))
  .join('\n');
const bridges = pages.match(/<ChapterBridge[\s\S]*?\/>/g) ?? [];
const target = (tag: string) => tag.match(/href="#([\w-]+)"/)![1];

describe('bridges between chapters', () => {
  it('uses one component for every bridge, eight of them to a new chapter', () => {
    expect(bridges).toHaveLength(11);
    expect(pages).not.toMatch(/class="(?:context-)?bridge"/);
    const chapters = bridges.filter((tag) => /\bnext=/.test(tag));
    expect(chapters.map((tag) => tag.match(/next="(\d\d) · /)![1])).toEqual(
      expect.arrayContaining(['01', '02', '03', '04', '05', '06', '07', '08']),
    );
    expect(chapters).toHaveLength(8);
  });

  it('lands every thread on the section it opens, and on no other', () => {
    const threaded = (pages.match(/<section[^>]*>/g) ?? [])
      .filter((tag) => tag.includes('data-threaded'))
      .map((tag) => tag.match(/\bid="([\w-]+)"/)![1]);
    expect(threaded.sort()).toEqual(bridges.map(target).sort());
  });

  it('is complete without motion: the thread is drawn by default', () => {
    expect(read('styles/reader.css')).toMatch(/--thread: 1;/);
    const motion = read('lib/motion.ts');
    expect(motion.indexOf('[data-bridge-question]')).toBeGreaterThan(
      motion.indexOf('if (!shouldAnimate) return;'),
    );
  });
});
