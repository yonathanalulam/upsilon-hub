const ignored = new Set('that this with their from into could first more finds study shows using these have what about after which reveal research scientists researchers'.split(' '));
const terms = title => new Set((title.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !ignored.has(w)));

// The input feed is newest first, so ties favor recent reports.
export function recommend(stories, history, saved = [], following = []) {
  const seen = new Set([...history, ...saved].map(item => item.url));
  const interests = [
    ...history.map((story,index) => ({
      ...story, weight: 0.85 ** index * (1 + Math.min(story.seconds || 0, 60) / 30)
    })),
    ...saved.slice(-20).reverse().map((story,index) => ({...story, weight: 1.6 * 0.9 ** index}))
  ].map(story => ({...story, words:terms(story.title)}));

  const candidates = stories.filter(item => !seen.has(item.url)).map(item => {
    const words = terms(item.title);
    let score = following.includes(item.category) ? 12 : 0;
    for (const h of interests) {
      const overlap = [...words].filter(word => h.words.has(word)).length;
      score += h.weight * ((item.category === h.category ? 3 : 0) + 2 * overlap);
    }
    return {item, score};
  }).filter(entry => entry.score > 0);

  const picks = [];
  while (picks.length < 4 && candidates.length) {
    candidates.sort((a,b) => b.score - a.score);
    const {item} = candidates.shift();
    picks.push(item);
    for (const other of candidates) {
      if (other.item.category === item.category) other.score *= 0.67;
      if (item.sourceName && other.item.sourceName === item.sourceName) other.score *= 0.85;
    }
  }
  return picks;
}
