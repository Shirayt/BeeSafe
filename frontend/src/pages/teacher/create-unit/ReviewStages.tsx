import type { StageKey, UnitV5 } from '@beesafe/shared';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { EditRequest } from './ReviewDrawer.tsx';
import {
  at,
  isWithin,
  itemSender,
  itemText,
  kingdomMessages,
  type Path,
  type PlacedMessage,
} from './review-model.ts';

/** What a stage's panel gets: the unit, and a way to open a part of it for editing */
export interface StagePanelProps {
  unit: UnitV5;
  busy: boolean;
  edit: (request: EditRequest) => void;
  /** The tab shown, kept by the review so it stays when the teacher goes to another stage and back */
  tab: string | undefined;
  onTab: (tab: string) => void;
  /** The one text being edited in its row, when there is one */
  inline: InlineEditing | undefined;
}

/** A text edited in its own row: where it is, its name, and what its save and cancel do */
export interface InlineEditing {
  path: Path;
  label: string;
  save: (text: string) => void;
  cancel: () => void;
}

/** The text being edited in the row of `row`, when it is in it */
function inlineIn(props: StagePanelProps, row: Path) {
  return props.inline && isWithin(props.inline.path, row) ? props.inline : undefined;
}

/** A text being edited in its row: the text, and small Save and Cancel under it. Esc cancels */
function InlineEdit({ editing, unit }: { editing: InlineEditing; unit: UnitV5 }) {
  const { t } = useTranslation();
  const start = at(unit, editing.path);
  const [text, setText] = useState(typeof start === 'string' ? start : '');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className="rv-inline">
      <textarea
        ref={ref}
        dir="auto"
        aria-label={editing.label}
        value={text}
        rows={Math.min(8, Math.max(2, Math.ceil(text.length / 70)))}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            editing.cancel();
          }
        }}
      />
      <div className="rv-inline-bar">
        <button
          type="button"
          className="btn"
          onClick={() => {
            editing.save(text);
          }}
        >
          {t('createUnit.review.save')}
        </button>
        <button type="button" className="btn alt" onClick={editing.cancel}>
          {t('createUnit.review.cancel')}
        </button>
      </div>
    </div>
  );
}

/** The pencil of an edit button */
function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
    </svg>
  );
}

/** A small button that opens a part for editing; its name says which */
export function EditButton({ label, busy, onClick }: { label: string; busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="rv-edit"
      aria-label={label}
      title={label}
      disabled={busy}
      onClick={onClick}
    >
      <PencilIcon />
    </button>
  );
}

type TabId =
  | 'general'
  | 'threads'
  | 'items'
  | 'links'
  | 'hints'
  | 'lesson'
  | 'opening'
  | 'suspicious'
  | 'safe'
  | 'warnings'
  | 'tricky'
  | 'scenario'
  | 'actions';

interface Tab {
  id: string;
  label: string;
  /** How many there are in it, when it is a list */
  count?: number;
}

/** The parts of a stage, as small tabs over one panel. The first one is shown until another is chosen */
function Tabs({
  tabs,
  current,
  onPick,
  children,
}: {
  tabs: Tab[];
  current: string | undefined;
  onPick: (tab: string) => void;
  children: (tab: string) => ReactNode;
}) {
  const { t } = useTranslation();
  const shown = tabs.find((tab) => tab.id === current)?.id ?? tabs[0]?.id ?? '';
  return (
    <>
      <div className="rv-tabs" role="group" aria-label={t('createUnit.review.parts')}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={tab.id === shown}
            onClick={() => {
              onPick(tab.id);
            }}
          >
            {tab.label}
            {tab.count !== undefined && <span className="rv-count">{tab.count}</span>}
          </button>
        ))}
      </div>
      <div className="rv-panel">{children(shown)}</div>
    </>
  );
}

/** Said where a list or a text is empty */
function Empty() {
  const { t } = useTranslation();
  return <p className="rv-empty">{t('createUnit.review.empty')}</p>;
}

/**
 * The texts of a part, a row each: their name, the text, and the pencil that edits it. The same table as the stage's
 * lists (.rv-table), with a column of names in place of the numbers
 */
function FieldTable({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <table className="rv-table rv-fields">
      <thead>
        <tr>
          <th scope="col">{t('createUnit.review.field')}</th>
          <th scope="col">{t('createUnit.v5.fields.text')}</th>
          <th scope="col">
            <span className="visually-hidden">{t('createUnit.review.edit')}</span>
          </th>
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

/**
 * A text of the stage, a row of a FieldTable: its name, the text, and its pencil; or nothing when the unit has none.
 * Its pencil edits it in its row
 */
function TextRow({
  label,
  text,
  path,
  props,
}: {
  label: string;
  text: string | undefined;
  path: Path;
  props: StagePanelProps;
}) {
  const { t } = useTranslation();
  if (text === undefined) return null;
  const editing = inlineIn(props, path);
  return (
    <tr>
      <th scope="row" className="rv-key">
        {label}
      </th>
      {editing ? (
        <td colSpan={2}>
          <InlineEdit editing={editing} unit={props.unit} />
        </td>
      ) : (
        <>
          <td className="rv-preview" dir="auto">
            {text}
          </td>
          <td>
            <EditButton
              label={t('createUnit.review.editWhat', { what: label })}
              busy={props.busy}
              onClick={() => {
                props.edit({ title: label, paths: [path], inline: true });
              }}
            />
          </td>
        </>
      )}
    </tr>
  );
}

/** One row of a ListTable: its texts, and what its pencil opens */
interface ListRow {
  key: string;
  cells: ReactNode[];
  /** Its name in the editor, as "Hint 2" */
  title: string;
  path: Path;
}

/** Numbered things of the same kind, a row each with its own pencil: the stage's lists all look like this */
function ListTable({
  heads,
  rows,
  props,
  className = '',
}: {
  heads: string[];
  rows: ListRow[];
  props: StagePanelProps;
  className?: string;
}) {
  const { t } = useTranslation();
  if (!rows.length) return <Empty />;
  return (
    <table className={`rv-table ${className}`}>
      <thead>
        <tr>
          <th scope="col">{t('createUnit.review.number')}</th>
          {heads.map((head) => (
            <th scope="col" key={head}>
              {head}
            </th>
          ))}
          <th scope="col">
            <span className="visually-hidden">{t('createUnit.review.edit')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          const editing = inlineIn(props, row.path);
          return (
            <tr key={row.key}>
              <td className="rv-num">{i + 1}</td>
              {editing ? (
                <td colSpan={row.cells.length + 1}>
                  <InlineEdit editing={editing} unit={props.unit} />
                </td>
              ) : (
                <>
                  {row.cells.map((cell, c) => (
                    <td
                      key={heads[c] ?? c}
                      className={c === row.cells.length - 1 ? 'rv-preview' : undefined}
                      dir="auto"
                    >
                      {cell}
                    </td>
                  ))}
                  <td>
                    <EditButton
                      label={t('createUnit.review.editWhat', { what: row.title })}
                      busy={props.busy}
                      onClick={() => {
                        props.edit({ title: row.title, paths: [row.path], inline: true });
                      }}
                    />
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** The heading of a part, and its other settings at the end of the row */
function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rv-head">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

/** The stage's hints, a row each */
function Hints({ stage, props }: { stage: StageKey; props: StagePanelProps }) {
  const { t } = useTranslation();
  const title = t('createUnit.review.tabs.hints');
  return (
    <ListTable
      heads={[title]}
      props={props}
      rows={(props.unit[stage].hints ?? []).map((hint, i) => ({
        key: `${String(i)}-${hint}`,
        cells: [hint],
        title: `${title} ${String(i + 1)}`,
        path: [stage, 'hints', i],
      }))}
    />
  );
}

/** The stage's lesson, said at its end */
function Lesson({ stage, props }: { stage: StageKey; props: StagePanelProps }) {
  const { t } = useTranslation();
  const lesson = props.unit[stage].lesson;
  if (lesson === undefined) return <Empty />;
  return (
    <FieldTable>
      <TextRow
        label={t('createUnit.review.tabs.lesson')}
        text={lesson}
        path={[stage, 'lesson']}
        props={props}
      />
    </FieldTable>
  );
}

/** A button that opens the parts of a stage no tab shows, when the unit has any */
function More({ stage, keys, props }: { stage: StageKey; keys: string[]; props: StagePanelProps }) {
  const { t } = useTranslation();
  const paths = keys.filter(
    (key) => (props.unit[stage] as unknown as Record<string, unknown>)[key] !== undefined,
  );
  if (!paths.length) return null;
  const title = t('createUnit.review.more');
  return (
    <button
      type="button"
      className="rv-more"
      disabled={props.busy}
      onClick={() => {
        props.edit({ title, paths: paths.map((key) => [stage, key]) });
      }}
    >
      {title}
    </button>
  );
}

/* ===== Stage 1: the phone case ===== */

export function PhoneCaseReview(props: StagePanelProps) {
  const { t } = useTranslation();
  const { unit, busy, edit } = props;
  const s1 = unit.s1;
  const field = (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
  const tab = (id: TabId, count?: number): Tab => ({
    id,
    label: t(`createUnit.review.tabs.${id}`),
    ...(count === undefined ? {} : { count }),
  });
  const numberOf = (id: string) => s1.items.findIndex((item) => item.id === id) + 1;
  return (
    <Tabs
      tabs={[
        tab('general'),
        tab('threads', s1.threads?.length ?? 0),
        tab('items', s1.items.length),
        tab('links', s1.connections.length),
        tab('hints', s1.hints?.length ?? 0),
        tab('lesson'),
      ]}
      current={props.tab}
      onPick={props.onTab}
    >
      {(shown) => {
        if (shown === 'general')
          return (
            <div className="rv-section">
              <SectionHead title={field('brief')}>
                <More stage="s1" keys={['phone', 'notebooks', 'endTitle', 'fallbackHints']} props={props} />
              </SectionHead>
              <FieldTable>
                <TextRow
                  label={field('tag')}
                  text={s1.brief.tag}
                  path={['s1', 'brief', 'tag']}
                  props={props}
                />
                <TextRow
                  label={field('title')}
                  text={s1.brief.title}
                  path={['s1', 'brief', 'title']}
                  props={props}
                />
                <TextRow
                  label={field('from')}
                  text={s1.brief.from}
                  path={['s1', 'brief', 'from']}
                  props={props}
                />
                <TextRow
                  label={field('text')}
                  text={s1.brief.text}
                  path={['s1', 'brief', 'text']}
                  props={props}
                />
                {s1.brief.steps?.map((step, i) => (
                  <TextRow
                    key={`${String(i)}-${step}`}
                    label={`${field('steps')} ${String(i + 1)}`}
                    text={step}
                    path={['s1', 'brief', 'steps', i]}
                    props={props}
                  />
                ))}
                <TextRow label={field('opening')} text={s1.opening} path={['s1', 'opening']} props={props} />
              </FieldTable>
            </div>
          );
        if (shown === 'threads')
          return (
            <ListTable
              heads={[field('name'), field('lastText')]}
              props={props}
              rows={(s1.threads ?? []).map((thread, i) => ({
                key: thread.id,
                cells: [thread.name, thread.lastText ?? thread.status ?? ''],
                title: thread.name,
                path: ['s1', 'threads', i],
              }))}
            />
          );
        if (shown === 'items')
          return (
            <table className="rv-table">
              <thead>
                <tr>
                  <th scope="col">{t('createUnit.review.number')}</th>
                  <th scope="col">{field('from')}</th>
                  <th scope="col">{field('text')}</th>
                  <th scope="col">
                    <span className="visually-hidden">{t('createUnit.review.edit')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {s1.items.map((item, i) => {
                  const title = `${field('items')} ${String(i + 1)}`;
                  const editing = inlineIn(props, ['s1', 'items', i]);
                  return (
                    <tr key={item.id}>
                      <td className="rv-num">{i + 1}</td>
                      {editing ? (
                        <td colSpan={3}>
                          <InlineEdit editing={editing} unit={unit} />
                        </td>
                      ) : (
                        <>
                          <td dir="auto">{itemSender(unit, item)}</td>
                          <td className="rv-preview" dir="auto">
                            {itemText(item)}
                          </td>
                          <td>
                            <EditButton
                              label={t('createUnit.review.editWhat', { what: title })}
                              busy={busy}
                              onClick={() => {
                                edit({ title, paths: [['s1', 'items', i]], inline: true });
                              }}
                            />
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          );
        if (shown === 'links')
          return s1.connections.length ? (
            <div className="rv-cards">
              {s1.connections.map((link, i) => {
                const title = `${field('connections')} ${String(i + 1)}`;
                const item = (id: string) => s1.items.find((each) => each.id === id);
                const a = item(link.a);
                const b = item(link.b);
                return (
                  <article key={link.id} className="rv-card">
                    <header className="rv-card-head">
                      <b>{title}</b>
                      <EditButton
                        label={t('createUnit.review.editWhat', { what: title })}
                        busy={busy}
                        onClick={() => {
                          edit({ title, paths: [['s1', 'connections', i]] });
                        }}
                      />
                    </header>
                    <div className="rv-pair">
                      <p dir="auto">
                        <span className="rv-num">{numberOf(link.a)}</span>
                        {a ? itemText(a) : link.a}
                      </p>
                      <p dir="auto">
                        <span className="rv-num">{numberOf(link.b)}</span>
                        {b ? itemText(b) : link.b}
                      </p>
                    </div>
                    <p className="rv-good" dir="auto">
                      {link.answer}
                    </p>
                    <details className="rv-wrongs">
                      <summary>{t('createUnit.review.wrongs', { count: link.wrong.length })}</summary>
                      <ul>
                        {link.wrong.map((wrong, w) => (
                          <li key={w} className="rv-bad" dir="auto">
                            {wrong}
                          </li>
                        ))}
                      </ul>
                    </details>
                    {link.question !== undefined && (
                      <p className="rv-soft" dir="auto">
                        {field('question')}: {link.question}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty />
          );
        if (shown === 'hints') return <Hints stage="s1" props={props} />;
        return <Lesson stage="s1" props={props} />;
      }}
    </Tabs>
  );
}

/* ===== Stage 2: the bee's kingdom ===== */

/** The messages of one kind, in the order of the unit, each with its world when it is in one */
function MessageList({
  messages,
  kind,
  props,
}: {
  messages: PlacedMessage[];
  kind: 'bad' | 'good';
  props: StagePanelProps;
}) {
  const { t } = useTranslation();
  const field = (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
  if (!messages.length) return <Empty />;
  const worlds = messages.some((each) => each.world);
  return (
    <table className={`rv-table rv-${kind}-rows`}>
      <thead>
        <tr>
          <th scope="col">{t('createUnit.review.number')}</th>
          <th scope="col">{field('from')}</th>
          <th scope="col">{field('text')}</th>
          {kind === 'bad' && <th scope="col">{field('sign')}</th>}
          {worlds && <th scope="col">{t('createUnit.review.world')}</th>}
          <th scope="col">
            <span className="visually-hidden">{t('createUnit.review.edit')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {messages.map(({ message, path, world }, i) => {
          const title = `${t(kind === 'bad' ? 'createUnit.v5.danger' : 'createUnit.v5.safe')} ${String(i + 1)}`;
          const editing = inlineIn(props, path);
          return (
            <tr key={path.join('.')}>
              <td className="rv-num">{i + 1}</td>
              {editing ? (
                <td colSpan={3 + (kind === 'bad' ? 1 : 0) + (worlds ? 1 : 0)}>
                  <InlineEdit editing={editing} unit={props.unit} />
                </td>
              ) : (
                <>
                  <td dir="auto">{message.from}</td>
                  <td className="rv-preview" dir="auto">
                    {message.text}
                  </td>
                  {kind === 'bad' && <td dir="auto">{message.sign ?? ''}</td>}
                  {worlds && <td>{world ? t(`createUnit.review.worlds.${world}`) : ''}</td>}
                  <td>
                    <EditButton
                      label={t('createUnit.review.editWhat', { what: title })}
                      busy={props.busy}
                      onClick={() => {
                        props.edit({ title, paths: [path], inline: true });
                      }}
                    />
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function KingdomReview(props: StagePanelProps) {
  const { t } = useTranslation();
  const { unit } = props;
  const s2 = unit.s2;
  const all = kingdomMessages(unit);
  const bad = all.filter(({ message }) => message.flag);
  const good = all.filter(({ message }) => !message.flag);
  const tab = (id: TabId, count?: number): Tab => ({
    id,
    label: t(`createUnit.review.tabs.${id}`),
    ...(count === undefined ? {} : { count }),
  });
  const openings = (s2.worlds ?? []).flatMap((world, i) =>
    world.opening === undefined
      ? []
      : [{ world: world.world, text: world.opening, path: ['s2', 'worlds', i, 'opening'] }],
  );
  return (
    <Tabs
      tabs={[
        tab('opening'),
        tab('suspicious', bad.length),
        tab('safe', good.length),
        tab('hints', s2.hints?.length ?? 0),
        tab('lesson'),
      ]}
      current={props.tab}
      onPick={props.onTab}
    >
      {(shown) => {
        if (shown === 'opening')
          return s2.opening === undefined && !openings.length ? (
            <Empty />
          ) : (
            <FieldTable>
              <TextRow
                label={t('createUnit.review.tabs.opening')}
                text={s2.opening}
                path={['s2', 'opening']}
                props={props}
              />
              {openings.map((opening) => (
                <TextRow
                  key={opening.world}
                  label={t(`createUnit.review.worlds.${opening.world}`)}
                  text={opening.text}
                  path={opening.path}
                  props={props}
                />
              ))}
            </FieldTable>
          );
        if (shown === 'suspicious') return <MessageList messages={bad} kind="bad" props={props} />;
        if (shown === 'safe') return <MessageList messages={good} kind="good" props={props} />;
        if (shown === 'hints') return <Hints stage="s2" props={props} />;
        return <Lesson stage="s2" props={props} />;
      }}
    </Tabs>
  );
}

/* ===== Stage 3: the time machine ===== */

/** The warnings: a short list of them beside the one chosen, shown as the message it is and what it teaches */
function Warnings({ props }: { props: StagePanelProps }) {
  const { t } = useTranslation();
  const field = (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
  const warnings = props.unit.s3.warnings;
  const [chosen, setChosen] = useState(0);
  if (!warnings.length) return <Empty />;
  const index = Math.min(chosen, warnings.length - 1);
  const warning = warnings[index];
  if (!warning) return <Empty />;
  const title = `${field('warnings')} ${String(index + 1)}`;
  return (
    <div className="rv-master">
      <ol className="rv-picker" aria-label={t('createUnit.review.tabs.warnings')}>
        {warnings.map((each, i) => (
          <li key={each.id}>
            <button
              type="button"
              aria-current={i === index || undefined}
              onClick={() => {
                setChosen(i);
              }}
            >
              <span className="rv-num">{i + 1}</span>
              <span className="rv-preview" dir="auto">
                {each.sign}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <section className="rv-detail" aria-label={title}>
        <header className="rv-card-head">
          <b>{title}</b>
          <EditButton
            label={t('createUnit.review.editWhat', { what: title })}
            busy={props.busy}
            onClick={() => {
              props.edit({ title, paths: [['s3', 'warnings', index]] });
            }}
          />
        </header>
        <div className="rv-message">
          {(warning.from !== undefined || warning.app !== undefined) && (
            <small dir="auto">{[warning.from, warning.app].filter(Boolean).join(' · ')}</small>
          )}
          <p dir="auto">{warning.text}</p>
        </div>
        <div className="rv-sign">
          <span className="rv-label">{field('sign')}</span>
          <p dir="auto">{warning.sign}</p>
        </div>
        <div className="rv-plain">
          <span className="rv-label">{field('why')}</span>
          <p dir="auto">{warning.why}</p>
        </div>
        <div className="rv-good">
          <span className="rv-label">{t('createUnit.review.reply')}</span>
          <p dir="auto">{warning.reply}</p>
        </div>
        <div className="rv-step-bar">
          <button
            type="button"
            className="btn alt"
            disabled={index === 0}
            onClick={() => {
              setChosen(index - 1);
            }}
          >
            {t('createUnit.review.prevWarning')}
          </button>
          <span className="rv-soft">
            {t('createUnit.review.of', { n: index + 1, total: warnings.length })}
          </span>
          <button
            type="button"
            className="btn alt"
            disabled={index === warnings.length - 1}
            onClick={() => {
              setChosen(index + 1);
            }}
          >
            {t('createUnit.review.nextWarning')}
          </button>
        </div>
      </section>
    </div>
  );
}

export function TimeMachineReview(props: StagePanelProps) {
  const { t } = useTranslation();
  const { unit } = props;
  const s3 = unit.s3;
  const field = (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
  const tab = (id: TabId, count?: number): Tab => ({
    id,
    label: t(`createUnit.review.tabs.${id}`),
    ...(count === undefined ? {} : { count }),
  });
  const tricky = s3.tricky ?? [];
  return (
    <Tabs
      tabs={[
        tab('general'),
        tab('warnings', s3.warnings.length),
        tab('tricky', tricky.length),
        tab('hints', s3.hints?.length ?? 0),
        tab('lesson'),
      ]}
      current={props.tab}
      onPick={props.onTab}
    >
      {(shown) => {
        if (shown === 'general')
          return (
            <div className="rv-section">
              <SectionHead title={t('createUnit.review.tabs.general')}>
                <More stage="s3" keys={['story', 'script']} props={props} />
              </SectionHead>
              {s3.chatName === undefined && s3.groupName === undefined && s3.story?.plea === undefined ? (
                <Empty />
              ) : (
                <FieldTable>
                  <TextRow
                    label={field('chatName')}
                    text={s3.chatName}
                    path={['s3', 'chatName']}
                    props={props}
                  />
                  <TextRow
                    label={field('groupName')}
                    text={s3.groupName}
                    path={['s3', 'groupName']}
                    props={props}
                  />
                  <TextRow
                    label={field('plea')}
                    text={s3.story?.plea}
                    path={['s3', 'story', 'plea']}
                    props={props}
                  />
                </FieldTable>
              )}
            </div>
          );
        if (shown === 'warnings') return <Warnings props={props} />;
        if (shown === 'tricky')
          return (
            <ListTable
              heads={[field('from'), field('text'), field('why')]}
              props={props}
              rows={tricky.map((each, i) => ({
                key: each.id,
                cells: [[each.from, each.app].filter(Boolean).join(' · '), each.text, each.why],
                title: `${t('createUnit.review.tabs.tricky')} ${String(i + 1)}`,
                path: ['s3', 'tricky', i],
              }))}
            />
          );
        if (shown === 'hints') return <Hints stage="s3" props={props} />;
        return <Lesson stage="s3" props={props} />;
      }}
    </Tabs>
  );
}

/* ===== Stage 4: the swarm ===== */

/** One kind of actions, as small cards whose explanation opens under them */
function Actions({ kind, props }: { kind: 'helpful' | 'harmful'; props: StagePanelProps }) {
  const { t } = useTranslation();
  const field = (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
  const actions = props.unit.s4[kind];
  const name = field(kind);
  return (
    <section className={`rv-actions rv-${kind}`}>
      <h3>
        {t(`createUnit.review.${kind}`)}
        <span className="rv-count">{actions.length}</span>
      </h3>
      <ListTable
        heads={[name, field('why')]}
        props={props}
        className={kind === 'helpful' ? 'rv-good-rows' : 'rv-harm-rows'}
        rows={actions.map((action, i) => ({
          key: `${String(i)}-${action.text}`,
          cells: [action.text, action.why],
          title: `${name} ${String(i + 1)}`,
          path: ['s4', kind, i],
        }))}
      />
    </section>
  );
}

export function SwarmReview(props: StagePanelProps) {
  const { t } = useTranslation();
  const { unit } = props;
  const s4 = unit.s4;
  const field = (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
  const tab = (id: TabId, count?: number): Tab => ({
    id,
    label: t(`createUnit.review.tabs.${id}`),
    ...(count === undefined ? {} : { count }),
  });
  return (
    <Tabs
      tabs={[
        tab('scenario'),
        tab('actions', s4.helpful.length + s4.harmful.length),
        tab('opening'),
        tab('hints', s4.hints?.length ?? 0),
        tab('lesson'),
      ]}
      current={props.tab}
      onPick={props.onTab}
    >
      {(shown) => {
        if (shown === 'scenario')
          return (
            <FieldTable>
              <TextRow label={field('friend')} text={s4.friend} path={['s4', 'friend']} props={props} />
              <TextRow label={field('scenario')} text={s4.scenario} path={['s4', 'scenario']} props={props} />
            </FieldTable>
          );
        if (shown === 'actions')
          return (
            <div className="rv-two">
              <Actions kind="helpful" props={props} />
              <Actions kind="harmful" props={props} />
            </div>
          );
        if (shown === 'opening')
          return s4.opening === undefined ? (
            <Empty />
          ) : (
            <FieldTable>
              <TextRow
                label={t('createUnit.review.tabs.opening')}
                text={s4.opening}
                path={['s4', 'opening']}
                props={props}
              />
            </FieldTable>
          );
        if (shown === 'hints') return <Hints stage="s4" props={props} />;
        return <Lesson stage="s4" props={props} />;
      }}
    </Tabs>
  );
}
