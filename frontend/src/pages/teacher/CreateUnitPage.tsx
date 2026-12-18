import { STAGES, type Unit } from '@beesafe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { usePublishPost } from '../../api/feed.ts';
import { useUpdateMe } from '../../api/me.ts';
import { unitQuery, useCreateUnit } from '../../api/units.ts';
import { contentLangOf } from '../../i18n/content-lang.ts';
import { TeacherHeader } from '../../components/TeacherHeader.tsx';
import { useToast } from '../../components/toast-context.ts';
import { useContent } from '../../content/content.ts';
import { unitInLanguage } from '../../content/unit-content.ts';
import { throwConfetti } from '../../effects/confetti.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useTimeouts } from '../../hooks/use-timeouts.ts';
import { useFormat } from '../../i18n/format.ts';
import { sheets } from '../../styles/sheets.ts';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';
import createUnitCss from './create-unit/create-unit.css?inline';
import { defaultDueDate, draftFrom, readyTopics, unitIdForTopic } from './create-unit/create-unit.ts';
import { AssignStep, type Assignment } from './create-unit/AssignStep.tsx';
import { DetailsStep, type TemplateState } from './create-unit/DetailsStep.tsx';
import { DoneStep, type Assigned } from './create-unit/DoneStep.tsx';
import { ReviewStep } from './create-unit/ReviewStep.tsx';
import { Steps } from './create-unit/Steps.tsx';
import { DEMO_CLASSES } from './demo-classes.ts';

/* In the order their rules count on: the shared sheets, then the page's own, which may change the shared look */
const SHEETS = [sheets.base, sheets.teacher, sheets.effects, sheets.theme, createUnitCss];

/* Making the unit takes a moment on screen, as when the AI wrote it: each template is "working" in turn, and the
   whole takes at least this long, so the teacher sees the four templates fill in */
const TEMPLATE_PACE_MS = 700;
const MIN_MAKING_MS = 3600;
const READY_PAUSE_MS = 700;

type StepNumber = 1 | 2 | 3 | 4;

/** What the template list shows when `working` templates are done and the one after them is being made */
const templatesAt = (working: number): TemplateState[] =>
  STAGES.map((_, i) => (i < working ? 'ok' : i === working ? 'work' : ''));

interface Draft {
  unit: Unit;
  topic: string;
}

/** The unit as it was saved, so that a second try to assign it does not save it twice */
interface Saved {
  unit: Unit;
  id: string;
}

/** /teacher/create-unit: a teacher makes a unit from a topic, reviews and approves it, and assigns it */
export function CreateUnitPage() {
  const { t } = useTranslation();
  /* A new unit starts the whole flow again: a new key forgets everything it held */
  const [run, setRun] = useState(0);
  usePageStyles(SHEETS);
  return (
    <>
      <title>{t('createUnit.pageTitle')}</title>
      <TeacherHeader />
      <CreateUnitFlow
        key={run}
        onNew={() => {
          setRun((previous) => previous + 1);
        }}
      />
    </>
  );
}

function CreateUnitFlow({ onNew }: { onNew: () => void }) {
  const { t, i18n } = useTranslation();
  const format = useFormat();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const timeouts = useTimeouts();
  const { data: content } = useContent('createUnit');
  const createUnit = useCreateUnit();
  const publishPost = usePublishPost();
  const updateMe = useUpdateMe();

  const [step, setStep] = useState<StepNumber>(1);
  const [making, setMaking] = useState(false);
  const [templates, setTemplates] = useState<readonly TemplateState[]>([]);
  const [message, setMessage] = useState('');
  const [topicError, setTopicError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [saving, setSaving] = useState(false);
  const [assigned, setAssigned] = useState<(Assigned & { unitId: string }) | null>(null);
  const [playing, setPlaying] = useState(false);
  const [defaultDue] = useState(() => defaultDueDate(new Date()));
  /* A draft is a new review: it starts its own step, with its own edits */
  const [draftNumber, setDraftNumber] = useState(0);
  const savedRef = useRef<Saved>(null);
  const firstRenderRef = useRef(true);

  /* A new screen starts at the top, and the screen reader reads it from its heading */
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    document.getElementById(`step-${String(step)}`)?.focus({ preventScroll: true });
  }, [step]);

  /* Without AI, only a topic with a ready-made unit can be made into a unit: say which ones can */
  const readyTopicsText = () =>
    format.list(
      readyTopics(content.topics).map((topic) => topic.label),
      { type: 'disjunction' },
    );

  const stopMaking = (error: string) => {
    timeouts.clear();
    setTemplates([]);
    setMessage('');
    setMaking(false);
    setTopicError(error);
  };

  const generate = async (topic: string): Promise<void> => {
    const unitId = unitIdForTopic(topic, content.topics);
    if (unitId === null) {
      setTopicError(t('createUnit.form.noAiPickReady', { topics: readyTopicsText() }));
      return;
    }
    setTopicError('');
    setMaking(true);
    setTemplates(templatesAt(0));
    for (let done = 1; done < STAGES.length; done++)
      timeouts.after(() => {
        setTemplates(templatesAt(done));
      }, done * TEMPLATE_PACE_MS);
    const minimum = new Promise<void>((resolve) => {
      timeouts.after(resolve, MIN_MAKING_MS);
    });
    try {
      /* A ready-made unit does not change, so the one already loaded is used */
      const [sample] = await Promise.all([
        queryClient.query({ ...unitQuery(unitId, contentLangOf(i18n)), staleTime: 'static' }),
        minimum,
      ]);
      /* In the test language the copy is pseudo too: it is the sample's own text */
      const copy = draftFrom(unitInLanguage(sample, i18n.resolvedLanguage));
      if (!copy) throw new Error(`The unit "${unitId}" has no template content to copy`);
      setTemplates(STAGES.map(() => 'ok'));
      setMessage(t('createUnit.templates.unitReady'));
      timeouts.after(() => {
        setDraft({ unit: copy, topic });
        setDraftNumber((previous) => previous + 1);
        setMaking(false);
        setMessage('');
        setStep(2);
      }, READY_PAUSE_MS);
    } catch (error) {
      console.warn('Could not make the unit:', error);
      stopMaking(t('createUnit.form.failedPickReady', { topics: readyTopicsText() }));
    }
  };

  const assign = async ({ classIds, due, share }: Assignment): Promise<void> => {
    if (!unit) return;
    setSaving(true);
    try {
      /* Saved once: when saving worked and sharing did not, trying again must not save a second copy */
      const unitId =
        savedRef.current?.unit === unit ? savedRef.current.id : (await createUnit.mutateAsync(unit)).unit.id;
      savedRef.current = { unit, id: unitId };
      const classes = DEMO_CLASSES.filter(({ id }) => classIds.includes(id));
      if (share)
        await publishPost.mutateAsync({
          unitId,
          classes: classes.length,
          authorName: content.demoTeacher.name,
          authorRole: content.demoTeacher.role,
          grade: content.demoTeacher.grade,
        });
      setAssigned({
        unitId,
        title: unit.title,
        students: classes.reduce((sum, { students }) => sum + students, 0),
        classes: classes.length,
        due,
        shared: share,
      });
      setStep(4);
      throwConfetti({ count: 60, maxDelay: 0.5 });
    } catch (error) {
      console.warn('Could not assign the unit:', error);
      toast.show(t('app.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const play = async (unitId: string): Promise<void> => {
    setPlaying(true);
    try {
      await updateMe.mutateAsync({ currentUnitId: unitId });
      await navigate('/');
    } catch (error) {
      console.warn('Could not open the unit:', error);
      toast.show(t('app.saveFailed'));
      setPlaying(false);
    }
  };

  return (
    <main className="wrap">
      <Steps step={making ? 2 : step} />

      <section className={step === 1 ? 'view on' : 'view'} id="step-1" tabIndex={-1}>
        <DetailsStep
          topicError={topicError}
          templates={templates}
          message={message}
          busy={making}
          onTopicChange={() => {
            setTopicError('');
          }}
          onGenerate={({ topic }) => {
            void generate(topic);
          }}
        />
      </section>

      <section className={step === 2 ? 'view on' : 'view'} id="step-2" tabIndex={-1}>
        {draft && (
          <ReviewStep
            key={draftNumber}
            initialUnit={draft.unit}
            topic={draft.topic}
            onBack={() => {
              setStep(1);
            }}
            onContinue={(approved) => {
              setUnit(approved);
              setStep(3);
            }}
          />
        )}
      </section>

      <section className={step === 3 ? 'view on' : 'view'} id="step-3" tabIndex={-1}>
        {unit && (
          <AssignStep
            defaultDue={defaultDue}
            busy={saving}
            onBack={() => {
              setStep(2);
            }}
            onAssign={(assignment) => {
              void assign(assignment);
            }}
          />
        )}
      </section>

      <section className={step === 4 ? 'view on' : 'view'} id="step-4" tabIndex={-1}>
        {assigned && (
          <DoneStep
            assigned={assigned}
            playing={playing}
            onNew={onNew}
            onPlay={() => {
              void play(assigned.unitId);
            }}
          />
        )}
      </section>
    </main>
  );
}
