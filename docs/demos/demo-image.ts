/**
 * The square brand mark used by the image overlay demos, served from `docs/public`: a stable,
 * same-origin URL, so exports embed it without CORS, and square, so `imageRadius` shows.
 */
export const DEMO_IMAGE =
  process.env.NODE_ENV === 'production'
    ? `${process.env.DOCS_HOMEPAGE}qr-mark.svg`
    : '/qr-mark.svg';
