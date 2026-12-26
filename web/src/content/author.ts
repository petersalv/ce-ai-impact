import { PREPRINT } from './preprint';

/**
 * The author's own words for About Me. Nothing here is inferred.
 * `npm run release:check` fails while this is null.
 */
export interface AuthorContact {
  /** Accessible name of the link, as on Home's masthead. */
  label: string;
  /** Visible name in About Me; the accessible name must contain it. */
  text: string;
  url: string;
  /** The same icon as on Home's masthead. */
  icon: 'mail' | 'linkedin' | 'github' | 'zenodo';
}

export interface AuthorProfile {
  /** Left out when the author prefers not to give one: no page or schema invents it. */
  name?: string;
  /** The author's position and base, shown under the name in the signature. */
  role?: string;
  /** First-person paragraphs. */
  bio: string[];
  portrait?: { src: string; alt: string };
  contact: AuthorContact[];
  approvedOn: string;
}

export const AUTHOR_PROFILE: AuthorProfile | null = {
  name: 'Pedro Sánchez Álvarez',
  role: 'Continental Europe AI Technology Lead in Real Estate Advisory, based in Madrid.',
  bio: [
    'Technology is advancing faster than society can absorb it. What will happen when it does? Time will tell!',
    'This independent personal project tests two things: what AI could change in Europe’s labour market, using official data from 27 countries, and how far new AI models can go in producing serious research.',
    'The data, methods, models and website code are on GitHub.',
    'Any question, comment or suggestion is welcome.',
  ],
  contact: [
    { label: 'Email the author', text: 'Email', url: 'mailto:Pedrosanchezal@gmail.com', icon: 'mail' },
    { label: 'The author on LinkedIn', text: 'LinkedIn', url: 'https://www.linkedin.com/in/psanchezal', icon: 'linkedin' },
    { label: 'The project on GitHub', text: 'GitHub', url: 'https://github.com/petersalv/ce-ai-impact', icon: 'github' },
    { label: 'Preprint on Zenodo, not peer reviewed', text: 'Preprint on Zenodo', url: PREPRINT.url, icon: 'zenodo' },
  ],
  approvedOn: '2026-12-22',
};
