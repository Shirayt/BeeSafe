/* The app frame: loads a unit from the backend, shows one of its games, and saves the game's result
   when it ends. Which unit and game: ?unit=stranger&game=time-machine (the first game when no game is given).
   The map, the closet, sign-in and the dashboard join here as screens (Tailwind), with a router. */
import { Suspense, useCallback, useEffect, useState } from 'react';
import type { GameResult } from '../../../shared/game.ts';
import type { Unit, UnitGame } from '../../../shared/unit.ts';
import { GAMES, isPlayable } from '../games/registry';
import { api } from '../shared/api';
import { t } from './i18n';

const params = new URLSearchParams(location.search);
const UNIT_ID = params.get('unit') ?? 'stranger';
const GAME_ID = params.get('game');

type Load = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; unit: Unit };

export function App() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [saveFailed, setSaveFailed] = useState(false);

  const fetchUnit = useCallback(() => {
    setLoad({ state: 'loading' });
    api.unit(UNIT_ID).then(
      (unit) => setLoad({ state: 'ready', unit }),
      () => setLoad({ state: 'failed' }),
    );
  }, []);
  useEffect(fetchUnit, [fetchUnit]);

  const game: UnitGame | undefined =
    load.state === 'ready'
      ? (load.unit.games.find((g) => g.gameId === GAME_ID) ?? (GAME_ID ? undefined : load.unit.games[0]))
      : undefined;

  const onFinish = useCallback(
    (result: GameResult) => {
      if (!game) return;
      setSaveFailed(false);
      api.saveProgress(UNIT_ID, game.gameId, result).catch(() => setSaveFailed(true));
    },
    [game],
  );

  const entry = game && isPlayable(game.gameId) ? GAMES[game.gameId] : undefined;

  return (
    <div className="stage3">
      <header className="top">
        <a href="../index.html">{t('common.backToMap')}</a>
        {entry && <h1>{t(entry.titleKey)}</h1>}
      </header>

      {load.state === 'loading' && <p className="note">{t('app.loading')}</p>}
      {load.state === 'failed' && (
        <section className="card">
          <p>{t('app.loadFailed')}</p>
          <button className="btn" onClick={fetchUnit}>
            {t('app.retry')}
          </button>
        </section>
      )}
      {load.state === 'ready' && !entry && <p className="note">{t('app.unknownGame')}</p>}
      {game && entry && (
        <Suspense fallback={<p className="note">{t('app.loading')}</p>}>
          <entry.Component key={`${UNIT_ID}/${game.gameId}`} input={game.input} onFinish={onFinish} />
        </Suspense>
      )}
      {saveFailed && (
        <p className="note" role="status">
          {t('app.saveFailed')}
        </p>
      )}
    </div>
  );
}
