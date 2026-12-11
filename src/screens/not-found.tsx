import { Button, ButtonRow, Card } from '../ui/index.ts';

/** an address with no page, or a page whose skill or article has gone */
export function NotFound() {
  return (
    <Card variant="empty">
      <h1>Not here</h1>
      <p>That page doesn’t exist, or the skill has moved.</p>
      <ButtonRow center>
        <Button variant="primary" href="#/">
          Home
        </Button>
        <Button href="#/courses">Courses</Button>
        <Button href="#/sitemap">All pages</Button>
      </ButtonRow>
    </Card>
  );
}
