import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');

describe('kinetic chapter headlines', () => {
  it('keeps only the Key findings kinetic headline and leaves the shell intact', () => {
    const marked = [
      'components/ChapterFrame.astro',
      'components/WorkStory.astro',
      'components/ExposureStory.astro',
      'components/Chapter04Europe.astro',
      'components/ContextStory.astro',
      'components/ClosingSection.astro',
      'components/EconomicStory.astro',
      'components/ExposureMix.astro',
    ].reduce((sum, file) => sum + (read(file).match(/<h2 data-kinetic/g) ?? []).length, 0);
    // Chapter title lines were removed: the section label and the step headline
    // carry each section. ChapterFrame keeps one optional mark, for Key findings.
    expect(marked).toBe(1);
    expect(read('components/KeyFindings.astro')).toMatch(/\s+kinetic[\s>]/);
    expect(read('pages/report/[geo].astro')).not.toMatch(/\bkinetic\b/);
    for (const file of ['components/EvidencePanel.astro', 'components/TerritoryPicker.astro']) {
      expect(read(file)).not.toContain('data-kinetic');
    }
  });

  it('splits only when motion runs and keeps words with figures still', () => {
    const motion = read('lib/motion.ts');
    const block = motion.slice(motion.indexOf('if (!shouldAnimate) return;'));
    expect(block).toMatch(/SplitText.create\(h, \{\s*type: 'words'/);
    expect(block).toContain("aria: 'auto'");
    expect(block).toContain('!/\\d/.test(');
    expect(block).toContain('scrub: true');
    expect(block).toContain('split.revert()');
  });
});
