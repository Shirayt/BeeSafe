import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseCalendarEvent } from '../../../content/types.ts';
import { AppBar, type ScreenProps } from './PhoneScreens.tsx';

/* Noa's calendar: a month, from Sunday, with today marked and a dot under each day with events; a day chosen shows
   its events, and under them the events to come. Its days and events are in the story (calendar). Ordinary life
   only: nothing in it goes on the board */

/** A day as the story writes it: YYYY-MM-DD */
const isoDay = (year: number, month: number, day: number) =>
  `${String(year)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** The day and month, as the phone writes them: 3.12 */
const shortDay = (iso: string) => `${String(Number(iso.slice(8)))}.${String(Number(iso.slice(5, 7)))}`;

/* In UTC, so the days do not move with the time zone of the computer */
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const firstWeekday = (year: number, month: number) => new Date(Date.UTC(year, month - 1, 1)).getUTCDay();

function EventRow({ event, withDay = false }: { event: CaseCalendarEvent; withDay?: boolean }) {
  return (
    <li className="cal-event">
      <i className="cal-dot" style={{ background: event.color }} aria-hidden="true" />
      <span className="main">
        <b>{event.title}</b>
        {event.time && <small>{event.time}</small>}
      </span>
      {withDay && <time dateTime={event.date}>{shortDay(event.date)}</time>}
    </li>
  );
}

export function CalendarApp({ story, go }: ScreenProps) {
  const appName = story.apps.find((app) => app.id === 'calendar')?.name ?? '';
  if (!story.calendar) return <AppBar title={appName} go={go} />;
  return <Month story={story} calendar={story.calendar} go={go} appName={appName} />;
}

function Month({
  calendar,
  appName,
  go,
}: Pick<ScreenProps, 'story' | 'go'> & {
  calendar: NonNullable<ScreenProps['story']['calendar']>;
  appName: string;
}) {
  const { t } = useTranslation();
  const { today, weekdays, months, events } = calendar;
  const [shown, setShown] = useState({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) });
  const [chosen, setChosen] = useState(today);
  const { year, month } = shown;
  const monthName = months[month - 1] ?? '';
  const eventsOn = (day: string) => events.filter((event) => event.date === day);
  const move = (by: number) => {
    const index = year * 12 + (month - 1) + by;
    setShown({ year: Math.floor(index / 12), month: (index % 12) + 1 });
  };
  const chosenEvents = eventsOn(chosen);
  const upcoming = events.filter((event) => event.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const chosenMonth = months[Number(chosen.slice(5, 7)) - 1] ?? '';

  return (
    <>
      <AppBar title={appName} go={go} />
      <div className="cal">
        <div className="cal-month">
          <button
            type="button"
            className="cal-move"
            aria-label={t('phoneInvestigation.phone.calendarPrev')}
            onClick={() => {
              move(-1);
            }}
          >
            ›
          </button>
          <h3 aria-live="polite">{`${monthName} ${String(year)}`}</h3>
          <button
            type="button"
            className="cal-move"
            aria-label={t('phoneInvestigation.phone.calendarNext')}
            onClick={() => {
              move(1);
            }}
          >
            ‹
          </button>
        </div>
        <div className="cal-weekdays" aria-hidden="true">
          {weekdays.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        <div className="cal-days" role="group" aria-label={`${monthName} ${String(year)}`}>
          {Array.from({ length: firstWeekday(year, month) }, (_, blank) => (
            <span key={`blank ${String(blank)}`} aria-hidden="true" />
          ))}
          {Array.from({ length: daysIn(year, month) }, (_, index) => {
            const day = index + 1;
            const iso = isoDay(year, month, day);
            const dayEvents = eventsOn(iso);
            const classes = ['cal-day', iso === today && 'today'].filter(Boolean).join(' ');
            return (
              <button
                key={iso}
                type="button"
                className={classes}
                data-day={iso}
                aria-pressed={iso === chosen}
                aria-current={iso === today ? 'date' : undefined}
                aria-label={
                  dayEvents.length
                    ? t('phoneInvestigation.phone.calendarDayEvents', {
                        day,
                        month: monthName,
                        count: dayEvents.length,
                      })
                    : t('phoneInvestigation.phone.calendarDay', { day, month: monthName })
                }
                onClick={() => {
                  setChosen(iso);
                }}
              >
                {day}
                <span className="cal-dots" aria-hidden="true">
                  {dayEvents.slice(0, 3).map((event) => (
                    <i key={event.title} className="cal-dot" style={{ background: event.color }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <section className="cal-section" aria-labelledby="calChosen">
          <h4 id="calChosen">
            {t('phoneInvestigation.phone.calendarEventsOn', {
              day: Number(chosen.slice(8)),
              month: chosenMonth,
            })}
          </h4>
          {chosenEvents.length ? (
            <ul className="cal-events">
              {chosenEvents.map((event) => (
                <EventRow key={event.title} event={event} />
              ))}
            </ul>
          ) : (
            <p className="cal-none">{t('phoneInvestigation.phone.calendarNoEvents')}</p>
          )}
        </section>

        <section className="cal-section" aria-labelledby="calUpcoming">
          <h4 id="calUpcoming">{t('phoneInvestigation.phone.calendarUpcoming')}</h4>
          <ul className="cal-events">
            {upcoming.map((event) => (
              <EventRow key={`${event.date} ${event.title}`} event={event} withDay />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
