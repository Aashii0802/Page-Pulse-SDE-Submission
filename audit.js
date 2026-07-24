'use strict';

const { fetchPage, FetchError } = require('./fetchPage');
const { parseHtml } = require('./parseHtml');

/**
 * Runs a full Page Pulse audit on a URL.
 * @param {string} targetUrl
 * @param {{ fetchImpl?: typeof fetchPage }} [opts] - fetchImpl is injectable for tests.
 * @returns {Promise<{ok: boolean, url: string, error?: {code: string, message: string}, report?: object}>}
 */
async function auditUrl(targetUrl, { fetchImpl = fetchPage } = {}) {
  if (!targetUrl || typeof targetUrl !== 'string' || !targetUrl.trim()) {
    return {
      ok: false,
      url: targetUrl || '',
      error: { code: 'INVALID_URL', message: 'A URL is required.' },
    };
  }

  // Be forgiving of "example.com" style input without a scheme.
  const normalizedUrl = /^https?:\/\//i.test(targetUrl.trim()) ? targetUrl.trim() : `https://${targetUrl.trim()}`;

  let page;
  try {
    page = await fetchImpl(normalizedUrl);
  } catch (err) {
    if (err instanceof FetchError) {
      return { ok: false, url: normalizedUrl, error: { code: err.code, message: err.message } };
    }
    return { ok: false, url: normalizedUrl, error: { code: 'UNKNOWN', message: err.message || 'Fetch failed' } };
  }

  const isHtml = page.contentType.toLowerCase().includes('text/html');
  if (!isHtml) {
    return {
      ok: false,
      url: normalizedUrl,
      error: {
        code: 'NON_HTML_RESPONSE',
        message: `Response was "${page.contentType || 'unknown content type'}", not HTML.`,
      },
      // Still useful even on failure: confirms the server responded.
      report: { httpStatus: page.status, responseTimeMs: page.responseTimeMs },
    };
  }

  const parsed = parseHtml(page.body);

  return {
    ok: true,
    url: normalizedUrl,
    report: {
      httpStatus: page.status,
      responseTimeMs: page.responseTimeMs,
      title: parsed.title,
      metaDescription: parsed.metaDescription,
      h1Count: parsed.h1Count,
      imagesTotal: parsed.imagesTotal,
      imagesMissingAlt: parsed.imagesMissingAlt,
      wordCount: parsed.wordCount,
    },
  };
}

module.exports = { auditUrl };
