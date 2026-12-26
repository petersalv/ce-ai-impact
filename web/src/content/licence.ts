/**
 * The licence for the site's text and figures.
 * It appears in the structured data, in llms.txt and on the
 * privacy page; while it is null none of them mention a licence. Nothing here is
 * inferred.
 */
export interface SiteLicence {
  /** Short name, for example "CC BY 4.0". */
  name: string;
  /** The licence's own page. */
  url: string;
}

export const SITE_LICENCE: SiteLicence | null = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};
