import { STORE } from '../core/store.ts';

export const HOME_SECTIONS = {
  today: 'Today',
  tiles: 'Daily goal, skills and badges',
  courses: 'My courses',
  cpm: 'In class now',
  recent: 'Pick up where you left off',
  next: 'Up next',
} as const;

export type HomeSection = keyof typeof HOME_SECTIONS;
export interface HomeLayout {
  order: HomeSection[];
  hidden: HomeSection[];
  compact: boolean;
}

const sections = Object.keys(HOME_SECTIONS) as HomeSection[];

export function readHomeLayout(): HomeLayout {
  const saved = STORE.get().profile.homeLayout as Partial<HomeLayout> | null | undefined;
  const sectionList = (value: unknown): HomeSection[] =>
    Array.isArray(value) ? [...new Set(value.filter((key): key is HomeSection => sections.includes(key)))] : [];
  const order = sectionList(saved?.order);
  sections.forEach((key, index) => {
    if (!order.includes(key)) order.splice(index, 0, key);
  });
  return { order, hidden: sectionList(saved?.hidden), compact: !!saved?.compact };
}

export function ArrangeHome({
  layout,
  open,
  save,
  close,
}: {
  layout: HomeLayout;
  open: boolean;
  save(patch: Partial<HomeLayout>, focus: string): void;
  close(): void;
}) {
  const move = (index: number, step: number) => {
    const order = [...layout.order];
    const key = order[index]!;
    order.splice(index, 1);
    order.splice(index + step, 0, key);
    save({ order }, `[data-k="${key}"] [data-move="${step}"]`);
  };
  return (
    <section className="card arrange" id="arrange" aria-labelledby="arrange-h" hidden={!open}>
      {open ? (
        <>
          <div className="row between" style={{ flexWrap: 'wrap', gap: 8 }}>
            <h2 id="arrange-h" style={{ margin: 0 }}>
              Arrange Home
            </h2>
            <button type="button" className="btn sm primary" id="arr-done" onClick={close}>
              Done
            </button>
          </div>
          <p className="small muted" style={{ margin: '4px 0 12px' }}>
            Move sections up or down, and hide the ones you don’t use. Hidden sections stay here, ready to show again.
          </p>
          <ol className="arr-list">
            {layout.order.map((key, index) => {
              const name = HOME_SECTIONS[key];
              const hidden = layout.hidden.includes(key);
              return (
                <li key={key} data-k={key} className={hidden ? 'off' : ''}>
                  <span className="arr-name">{name}</span>
                  <button
                    type="button"
                    className="btn sm ghost"
                    data-move="-1"
                    aria-label={`Move ${name} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    className="btn sm ghost"
                    data-move="1"
                    aria-label={`Move ${name} down`}
                    disabled={index === layout.order.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    Down
                  </button>
                  <label className="arr-show">
                    <input
                      type="checkbox"
                      className="switch"
                      data-show=""
                      checked={!hidden}
                      disabled={key === 'today'}
                      onChange={(ev) =>
                        save(
                          {
                            hidden: ev.target.checked
                              ? layout.hidden.filter((item) => item !== key)
                              : [...layout.hidden, key],
                          },
                          `[data-k="${key}"] [data-show]`,
                        )
                      }
                    />
                    <span>Show</span>
                  </label>
                </li>
              );
            })}
          </ol>
          <label className="arr-compact">
            <input
              type="checkbox"
              className="switch"
              id="arr-compact"
              checked={layout.compact}
              onChange={(ev) => save({ compact: ev.target.checked }, '#arr-compact')}
            />
            <span>
              <b>A short Home on a phone</b>
              <span className="small muted">Only Continue and Today, with the rest of Home one tap away</span>
            </span>
          </label>
          <div className="btn-row">
            <button
              type="button"
              className="btn sm ghost"
              id="arr-reset"
              onClick={() => save({ order: [...sections], hidden: [] }, '#arr-reset')}
            >
              Back to the usual order
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
