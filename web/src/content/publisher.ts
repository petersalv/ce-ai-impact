/**
 * Who publishes the site and answers privacy questions.
 * While this is null the privacy page says
 * the contact is still to come, and `npm run release:check` fails. Nothing here
 * is inferred.
 */
export interface SitePublisher {
  /** Left out when the author prefers not to give one: the page then says "its author". */
  name?: string;
  email: string;
  /** Country the site is published from, in English. */
  country: string;
}

export const SITE_PUBLISHER: SitePublisher | null = {
  email: 'Pedrosanchezal@gmail.com',
  country: 'Spain',
};
