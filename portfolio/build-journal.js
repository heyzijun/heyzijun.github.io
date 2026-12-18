import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const template = new URL('./log.template.html', import.meta.url);

function renderJournal(source) {
  const content = readFileSync(source, 'utf8');
  const tokens = marked.lexer(content);
  const heading = tokens[0];
  if (heading?.type !== 'heading' || heading.depth !== 1) {
    throw new Error('The journal must begin with a level-one heading.');
  }
  const title = heading.text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return readFileSync(template, 'utf8')
    .replaceAll('{{title}}', () => title)
    .replace('{{journal}}', () => marked.parse(content));
}

export function portfolioJournal() {
  return ['atlantis', 'bloom-trail'].map(journalPlugin);
}

function journalPlugin(directory) {
  const source = new URL(`./${directory}/log.md`, import.meta.url);
  const output = `portfolio/${directory}/log.html`;
  let isBuild;
  return {
    name: `portfolio-journal-${directory}`,
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    configureServer(server) {
      server.middlewares.use('/' + output, (_request, response, next) => {
        try {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(renderJournal(source));
        } catch (error) {
          next(error);
        }
      });
    },
    buildStart() {
      if (!isBuild) return;
      this.addWatchFile(fileURLToPath(source));
      this.addWatchFile(fileURLToPath(template));
      this.emitFile({ type: 'asset', fileName: output, source: renderJournal(source) });
    },
  };
}
