import { readFileSync } from 'fs';
import { join } from 'path';

// Link-preview crawlers read the served HTML and never run the app
const html = readFileSync(join(__dirname, '../public/index.html'), 'utf8');

test.each(['og:title', 'og:description', 'og:url', 'og:image'])('serves %s in the static HTML', (tag) => {
  expect(html).toMatch(new RegExp(`<meta property="${tag}" content="[^"]+"`));
});
