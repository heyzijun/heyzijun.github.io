import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const source = new URL('./atlantis/log.md', import.meta.url);
const template = new URL('./atlantis/log.template.html', import.meta.url);
const output = 'portfolio/atlantis/log.html';

const markdown = new Marked({
  walkTokens(token) {
    const assetPrefix = '../../public/';
    if (token.type === 'link' && token.href.startsWith(assetPrefix)) {
      const relative = posix.relative(posix.dirname(output), token.href.slice(assetPrefix.length));
      token.href = relative.startsWith('../') ? relative : './' + relative;
    }
  },
});

function renderJournal() {
  const content = readFileSync(source, 'utf8');
  const tokens = markdown.lexer(content);
  const heading = tokens[0];
  if (heading?.type !== 'heading' || heading.depth !== 1) {
    throw new Error('The Atlantis journal must begin with a level-one heading.');
  }
  const title = heading.text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return readFileSync(template, 'utf8')
    .replace('{{title}}', () => title)
    .replace('{{journal}}', () => markdown.parse(content));
}

export function portfolioJournal() {
  let isBuild;
  return {
    name: 'portfolio-journal',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    configureServer(server) {
      server.middlewares.use('/' + output, (_request, response, next) => {
        try {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(renderJournal());
        } catch (error) {
          next(error);
        }
      });
    },
    buildStart() {
      if (!isBuild) return;
      this.addWatchFile(fileURLToPath(source));
      this.addWatchFile(fileURLToPath(template));
      this.emitFile({ type: 'asset', fileName: output, source: renderJournal() });
    },
  };
}
