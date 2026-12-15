import * as cheerio from 'cheerio';

export function cleanText(text = '') {
  return cheerio.load(text, {}, false).text().replace(/\s+/g, ' ')
    .replace(/\s*The post .* appeared first on .*$/i, '').trim();
}

export function parsePage(html, url) {
  const $ = cheerio.load(html);
  let image;
  try {
    const src = $('meta[property="og:image"]').attr('content');
    if (src) image = new URL(src, url).href;
  } catch {}
  if ($('meta[name="robots"][content*="nosnippet"], [data-paywall], [itemprop="isAccessibleForFree"][content="false"]').length)
    return { image };

  $('aside, nav, footer, header, figure, script, style, [hidden], [data-nosnippet], .related, .newsletter, .advertisement, .caption, .comments').remove();
  const body = $('[itemprop="articleBody"], #text, #story_text, .article-body, .article-content, .entry-content, #article-body').first();
  const root = body.length ? body : $('article').first();
  let paragraphs = [...new Set(root.find('p').map((_, p) => cleanText($(p).text())).get())]
    .filter(p => p.length >= 55 && !/^(sign up|subscribe|related|read more|join |get the |more information|copyright|image credit|by |follow us|support |advertisement|this story was|want to |please |you can |for more |we may earn)|newsletter|affiliate commission|all rights reserved/i.test(p));

  const disclaimer = paragraphs.findIndex(p => /This summary was automatically generated/i.test(p));
  if (disclaimer >= 0) paragraphs = paragraphs.slice(disclaimer + 1);
  paragraphs = paragraphs.filter(p => !p.startsWith('This article has been reviewed'));

  // Keep the opening only, always leaving the rest at the publisher.
  const budget = Math.min(1800, paragraphs.join(' ').length * 0.4);
  const opening = [];
  let length = 0;
  for (const p of paragraphs) {
    if (length + p.length > budget || opening.length >= 6) break;
    opening.push(p);
    length += p.length;
  }
  return { image, preview: opening.join('\n\n') };
}

export async function fetchPage(url) {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Upsilon-Hub-NewsAggregator/1.0 (+https://upsilon-hub.vercel.app)', Accept: 'text/html' },
      signal: AbortSignal.timeout(25000)
    });
    if (response.ok) return parsePage(await response.text(), url);
  } catch {}
  return {};
}
