import { useTranslation } from 'react-i18next';
import type { Filters, KindFilter } from './posts.ts';
import { useTagLabel } from './tag-label.ts';

export interface FeedBarsProps {
  filters: Filters;
  /** What the search field holds, as typed */
  search: string;
  tags: readonly string[];
  onSearch: (text: string) => void;
  onTag: (tag: string | null) => void;
  onKind: (kind: KindFilter) => void;
}

/* The buttons that filter by kind, in order, and the text of each */
const KIND_BUTTONS = [
  { kind: 'all', label: 'educatorFeed.filters.allKinds' },
  { kind: 'unit', label: 'educatorFeed.filters.units' },
  { kind: 'lesson', label: 'educatorFeed.filters.lessons' },
] as const satisfies readonly { kind: KindFilter; label: string }[];

/** The title and the search field, and under them the buttons that filter the feed by sign and by kind */
export function FeedBars({ filters, search, tags, onSearch, onTag, onKind }: FeedBarsProps) {
  const { t } = useTranslation();
  const tagLabel = useTagLabel();
  return (
    <>
      <div className="fbar">
        <h2>{t('educatorFeed.allPosts')}</h2>
        <input
          className="search"
          id="q"
          type="search"
          placeholder={t('educatorFeed.search')}
          aria-label={t('educatorFeed.search')}
          value={search}
          onChange={(event) => {
            onSearch(event.target.value);
          }}
        />
      </div>
      <div className="fbar">
        <div className="chips" id="chips" role="group" aria-label={t('educatorFeed.filters.byTag')}>
          {[null, ...tags].map((tag) => (
            <button
              type="button"
              className="chip"
              key={tag ?? ''}
              aria-pressed={tag === filters.tag}
              onClick={() => {
                onTag(tag);
              }}
            >
              {tag === null ? t('educatorFeed.filters.allTags') : tagLabel(tag)}
            </button>
          ))}
        </div>
        <div className="chips" id="kinds" role="group" aria-label={t('educatorFeed.filters.byKind')}>
          {KIND_BUTTONS.map(({ kind, label }) => (
            <button
              type="button"
              className="chip"
              key={kind}
              aria-pressed={kind === filters.kind}
              onClick={() => {
                onKind(kind);
              }}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
