/**
 * Live Wikipedia REST Summary + MediaWiki Langlinks enricher.
 * Fetches verified encyclopedic summaries in the active UI language with caching and graceful fallback.
 */

const summaryCache = new Map();
const langlinkCache = new Map();

/** The site shows no long dashes, and Wikipedia's texts are full of them. */
function withoutLongDashes(text) {
  return text.replace(/[‒–—―]+/g, '-');
}

function encodeWikiTitle(title) {
  return encodeURIComponent(title.replace(/ /g, '_'));
}

async function resolveLangLink(srcLang, srcTitle, targetLang, signal) {
  if (!srcLang || !srcTitle || srcLang === targetLang) {
    return { lang: srcLang, title: srcTitle };
  }
  const cacheKey = `${srcLang}:${srcTitle}->${targetLang}`;
  if (langlinkCache.has(cacheKey)) {
    return langlinkCache.get(cacheKey);
  }
  try {
    const url =
      `https://${srcLang}.wikipedia.org/w/api.php` +
      `?action=query&origin=*&redirects=1&prop=langlinks&lllang=${encodeURIComponent(targetLang)}` +
      `&titles=${encodeURIComponent(srcTitle)}&format=json`;
    const resp = await fetch(url, { signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const pages = data?.query?.pages || {};
    const firstPage = Object.values(pages)[0];
    const ll = firstPage?.langlinks?.[0];
    const resolved = ll && ll['*']
      ? { lang: targetLang, title: ll['*'] }
      : { lang: srcLang, title: srcTitle };
    langlinkCache.set(cacheKey, resolved);
    return resolved;
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return { lang: srcLang, title: srcTitle };
  }
}

async function fetchRestSummary(lang, title, signal) {
  const key = `${lang}:${title}`;
  if (summaryCache.has(key)) {
    return summaryCache.get(key);
  }
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeWikiTitle(title)}`;
  const resp = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  // A list of namesakes describes none of them
  if (data.type === 'disambiguation') return null;
  const result = {
    lang,
    title: withoutLongDashes(data.title || title),
    extract: withoutLongDashes(data.extract || ''),
    description: withoutLongDashes(data.description || ''),
    thumbnail: data.thumbnail?.source || null,
    url: data.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeWikiTitle(title)}`,
  };
  summaryCache.set(key, result);
  return result;
}

export async function fetchNodeWikiSummary(node, targetLang, signal) {
  if (!node?.wikiLang || !node?.wikiTitle) {
    return null;
  }
  const resolved = await resolveLangLink(node.wikiLang, node.wikiTitle, targetLang, signal);
  try {
    return await fetchRestSummary(resolved.lang, resolved.title, signal);
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    if (resolved.lang !== node.wikiLang) {
      return await fetchRestSummary(node.wikiLang, node.wikiTitle, signal);
    }
    return null;
  }
}
