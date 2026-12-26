/**
 * Share previews for each report, rendered by docs/brand/render-report-cards.mjs.
 * The JSON records the figures printed on each image, so a test can flag a
 * card that no longer matches the data.
 */
import cards from './social-cards.json';

export interface SocialCard {
  image: string;
  share: string;
  euShare: string;
  alt: string;
}

const CARDS = cards.cards as Record<string, SocialCard>;

export function getReportSocialCard(slug: string): { path: string; alt: string } {
  const card = CARDS[slug];
  if (!card)
    throw new Error(
      `No share preview for /report/${slug}/. Run docs/brand/render-report-cards.mjs.`,
    );
  return { path: card.image, alt: card.alt };
}

export function getAllSocialCards(): Readonly<Record<string, SocialCard>> {
  return CARDS;
}

export const SOCIAL_CARDS_EDITION: string = cards.edition;
