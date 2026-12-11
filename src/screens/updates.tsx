/* Updates (#/new): everything added to Procademy, newest first, a card per day. The list is in
   src/shell/whatsnew.ts, which the "New in Procademy" popup reads too. */
import { UPDATES } from '../shell/whatsnew.ts';
import { Card } from '../ui/index.ts';

// links outside the app (the privacy page) go to the website, from the offline file too
const site = () => (window.MOVE ? MOVE.siteBase() : '').replace(/[^/]*$/, '');
const when = (iso: string) =>
  new Date(iso + 'T12:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

export function UpdatesScreen() {
  return (
    <div className="whatsnew">
      <h1>Updates</h1>
      <p className="muted" style={{ marginTop: -4 }}>
        Everything added to Procademy, newest first.
      </p>
      {UPDATES.map(([iso, items]) => (
        <Card key={iso} as="section">
          <h2>
            <time dateTime={iso}>{when(iso)}</time>
          </h2>
          <ul className="wn-list">
            {items.map(([href, name, what]) => (
              <li key={href + name}>
                <div>
                  <a href={href.startsWith('#') ? href : site() + href}>{name}</a>
                  <div className="small muted">{what}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
