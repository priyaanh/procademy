/* Help: every article as a card (#/help), and one article's steps with links to try it (#/help/<id>). The articles
   are in src/shell/help.ts, where the main search finds them too. */
import { type Article, ARTICLES } from '../shell/help.ts';
import { Button, ButtonRow, Card, Icon } from '../ui/index.ts';
import { NotFound } from './not-found.tsx';

function HelpIndex() {
  return (
    <>
      <h1>Help</h1>
      <p className="muted">
        Short how-tos for every part of Procademy. <a href="#/feedback">Send feedback</a> about a bug or an idea. For a
        math question, <a href="#/tutor">ask the tutor</a>.
      </p>
      <div className="help-grid">
        {ARTICLES.map(([id, title, line, icon]) => (
          <Card key={id} href={`#/help/${id}`} className="help-card">
            <span className="help-ic">
              <Icon name={icon} size={22} />
            </span>
            <span>
              <b>{title}</b>
              <span className="small muted">{line}</span>
            </span>
          </Card>
        ))}
      </div>
    </>
  );
}

function HelpArticle({ article }: { article: Article }) {
  const [id, title, line, , steps, links] = article;
  const next = ARTICLES[(ARTICLES.findIndex((a) => a[0] === id) + 1) % ARTICLES.length]!;
  return (
    <article className="help-article">
      <h1>{title}</h1>
      <p className="muted help-line">{`${line}.`}</p>
      <ol className="help-steps">
        {steps.map((step) => (
          // the steps are this app's own text, with <b> and links in them (src/shell/help.ts), never a learner's
          <li key={step} dangerouslySetInnerHTML={{ __html: step }} />
        ))}
      </ol>
      <ButtonRow>
        {links.map(([href, label], i) => (
          <Button key={href} variant={i ? 'default' : 'primary'} href={href}>
            {label}
          </Button>
        ))}
      </ButtonRow>
      <p className="small muted help-next">
        Next: <a href={`#/help/${next[0]}`}>{next[1]}</a> · <a href="#/help">All help</a>
      </p>
    </article>
  );
}

/** Help's page: the list of articles, or the one asked for (id) */
export function HelpScreen({ id }: { id?: string }) {
  if (id === undefined) return <HelpIndex />;
  const article = ARTICLES.find((a) => a[0] === id);
  return article ? <HelpArticle article={article} /> : <NotFound />;
}
