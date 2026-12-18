/** Site name. Prefixes page titles and supplies `og:site_name`. */
export const SITE_NAME = "OpenLatch";
/** Fallback meta description for pages that don't set their own. */
export const SITE_DESCRIPTION =
  "OpenLatch is the authority layer for enterprise AI agents. Every action is decided on your terms before it runs.";
/** Canonical origin. Resolves canonical URLs, social images, and the sitemap. */
export const SITE_URL = "https://openlatch.vercel.app";
/** BCP 47 locale tag used to format dates and numbers. */
export const SITE_LOCALE = "en-US";
/** Routes excluded from search and the sitemap. Surrounding slashes are ignored. */
export const NOINDEX_ROUTES: string[] = ["/404", "/dev"];
