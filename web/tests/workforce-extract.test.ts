import { describe, expect, it } from 'vitest';
import { lfsPointerOid, reduceWorkforceCsv } from '../scripts/workforce-extract.ts';

describe('workforce extract', () => {
  const header = '\uFEFFgeo;nace;activity;size;enterprises;persons_employed;coverage_pct;pct_2411';
  const file = [
    header,
    'ES;C;"Manufacturing; food";All sizes;100;2000;97.5;3.1',
    'ES;C;"Manufacturing; food";0-9 persons employed;80;300;96.0;2.0',
    'ES;J;Information and communication;All sizes;50;900;99.0;12.4\r',
    'ES;K;Finance;All sizes;20;;88.0;7.7\r',
  ].join('\n');

  it('keeps the rows and columns data:build reads, and section J verbatim', () => {
    expect(reduceWorkforceCsv(file).split('\n')).toEqual([
      header,
      'ES;C;"Manufacturing; food";All sizes;100;2000;;',
      'ES;J;Information and communication;All sizes;50;900;99.0;12.4\r',
      'ES;K;Finance;All sizes;20;;;\r',
    ]);
  });

  it('reads the sha256 of a Git LFS pointer and leaves real files alone', () => {
    const oid = 'c13ff42a1421024960ac2917408ce105ea5afec6cdb5bec53fc2129d4dfd5cab';
    expect(
      lfsPointerOid(
        `version https://git-lfs.github.com/spec/v1\noid sha256:${oid}\nsize 166267098\n`,
      ),
    ).toBe(oid);
    expect(lfsPointerOid('PK\u0003\u0004')).toBeNull();
  });
});
