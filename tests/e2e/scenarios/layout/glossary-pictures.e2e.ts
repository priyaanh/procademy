// The glossary's small pictures (hypotenuse, more than 90°, x-axis, crosses the y-axis…): every label inside its
// picture, measured in the browser.
import { expect, test } from '../../utils/index.ts';

test('glossary: every picture’s labels are inside the picture', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/words/absolute-value');
  const pictures = page.locator('svg.word-pic');
  await expect(pictures.first()).toBeAttached();
  const outside = await pictures.evaluateAll((svgs) =>
    (svgs as SVGSVGElement[]).flatMap((svg) => {
      const v = svg.viewBox.baseVal;
      return [...svg.querySelectorAll('text')]
        .filter((t) => {
          const b = t.getBBox();
          return (
            b.x < v.x - 0.5 ||
            b.x + b.width > v.x + v.width + 0.5 ||
            b.y < v.y - 0.5 ||
            b.y + b.height > v.y + v.height + 0.5
          );
        })
        .map((t) => t.textContent);
    }),
  );
  expect(outside).toEqual([]);
});
