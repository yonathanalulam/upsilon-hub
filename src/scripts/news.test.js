import test from 'node:test';
import assert from 'node:assert/strict';
import { recommend } from './recommend.js';
import { cleanText, parsePage } from './preview.js';

test('recommendations favor recent topics, exclude opened links and leave cold starts empty', () => {
  const articles = ['Optics','Solar','Optics','Solar'].map((category,i) => ({
    title: ['Laser cavity','Stars','Mirrors','Sun'][i], category, url: String(i)
  }));
  assert.deepEqual(recommend(articles, []), []);
  assert.deepEqual(recommend(articles, articles.slice(0,2)), [articles[2],articles[3]]);
  assert.deepEqual(recommend(articles, articles.slice(0,2).reverse()), [articles[3],articles[2]]);
  assert.equal(recommend([{url:'5',title:'Laser cooling',category:'Quantum'}], articles)[0].url,'5');
});

test('extract an incomplete opening with clean paragraph boundaries and no publisher notices', () => {
  const paragraphs = Array.from({length:16}, (_,i) => 'Paragraph ' + i + ' about the origin of the universe and its bright young galaxies.');
  const body = '<article><aside><p>Ignore this text' + 'x'.repeat(60) + '</p></aside>' +
    '<p>This article has been reviewed according to our policies.</p>' +
    paragraphs.map(p => '<p>' + p + '</p>').join('') + '</article>';
  const {preview} = parsePage(body);
  assert.deepEqual(preview.split('\n\n'), paragraphs.slice(0,6));
  assert.equal(parsePage('<meta name="robots" content="nosnippet">' + body).preview, undefined);
  assert.equal(parsePage('<article><p>' + paragraphs[0] + '</p></article>').preview, '');
  assert.equal(cleanText('Earth&rsquo;s atmosphere&mdash;why? The post example appeared first on Physics World.'), 'Earth’s atmosphere—why?');
});

test('time spent reading, saved stories and followed topics influence unread picks', () => {
  const items = ['Stars','Light','Light','Stars','Fusion','Stars'].map((category,i) => ({
    title: String(i), category, url: String(i)
  }));
  const history = [items[0], {...items[1],seconds:45}];
  assert.equal(recommend(items, history)[0], items[2]);
  assert.deepEqual(recommend(items, [], [items[1]]), [items[2]]);
  assert.equal(recommend(items, history, [], ['Fusion'])[0], items[4]);
  assert.deepEqual(recommend(items, history, [items[2]]), [items[3],items[5]]);
  assert.deepEqual(recommend(items, [], [], ['Stars','Light']).slice(0,2), [items[0],items[1]]);
});
