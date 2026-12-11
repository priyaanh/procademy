/* All pages (#/sitemap): every page in one place, in the groups More lists too (VIEWS.pageGroups), then the
   tools by subject. */
import { Button, Card } from '../ui/index.ts';

type Links = [href: string, title: string][];

function Group({ name, links }: { name: string; links: Links }) {
  return (
    <Card as="section" variant="tight" className="sm-group">
      <h2>{name}</h2>
      <ul>
        {links.map(([href, title]) => (
          <li key={href}>
            <a href={href}>{title}</a>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function takeTour() {
  window.STORE.setProfile({ tourNext: true });
  location.hash = '#/';
}

export function SitemapScreen() {
  const g = window.VIEWS.pageGroups();
  return (
    <>
      <div className="row between sm-head">
        <div>
          <h1>All pages</h1>
          <p className="muted" style={{ margin: 0 }}>
            Everything in Procademy, in one place. The same list is under More.
          </p>
        </div>
        <Button id="tour-again" onClick={takeTour}>
          Take the 30-second tour
        </Button>
      </div>
      <div className="sitemap">
        {[g.day, g.practice, g.courses, g.help, g.you].map(([name, links]) => (
          <Group key={name} name={name} links={links} />
        ))}
      </div>
      <div className="section-title">
        <h2>Tools by subject</h2>
        <a className="small" href="#/tools">
          Open Tools →
        </a>
      </div>
      <div className="sitemap sm-tools">
        {g.tools.map(([name, links]) => (
          <Group key={name} name={name} links={links} />
        ))}
      </div>
    </>
  );
}
