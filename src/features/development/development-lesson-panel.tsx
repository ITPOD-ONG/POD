"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ExerciseSubmission } from "@/domain/evaluation";
import { selectNextExercise } from "@/domain/adaptive-learning";
import { completeEducationalLesson, recordExerciseAttempt } from "@/domain/educational-progress";
import type { Lesson, Locale } from "@/domain/model";
import { learningWorlds } from "@/content/worlds";
import { BrowserProgressStore } from "@/storage/browser-progress-store";
import type { ProgressState } from "@/storage/progress-state";

type Phase = "loading" | "idle" | "active" | "complete";

const ui = {
  hu: {
    eyebrow: "Mérnöki tesztfelület",
    title: "POD alkalmazásalap",
    warning: "Szemléltető tartalom — nem jóváhagyott tananyag vagy végleges dizájn.",
    start: "Mintalecke indítása",
    submit: "Válasz ellenőrzése",
    next: "Következő feladat",
    reset: "Fejlesztői profil törlése",
    xp: "XP",
    bridge: "Hídelemek",
    regions: "Feloldott régiók",
    complete: "A mintalecke kész.",
    restored: "A fejlődés helyben, verziózott böngészőtárban marad.",
    checkDiacritics: "Ellenőrizd az ékezeteket.",
    unavailable: "Ez a feladat jelenleg nem érhető el.",
    storageError: "A mentés sikertelen. Próbáld újra.",
  },
  ro: {
    eyebrow: "Interfață tehnică temporară",
    title: "Fundația aplicației POD",
    warning: "Conținut ilustrativ — nu este curriculum aprobat sau design final.",
    start: "Pornește lecția demonstrativă",
    submit: "Verifică răspunsul",
    next: "Exercițiul următor",
    reset: "Resetează profilul de dezvoltare",
    xp: "XP",
    bridge: "Elemente de pod",
    regions: "Regiuni deblocate",
    complete: "Lecția demonstrativă este completă.",
    restored: "Progresul rămâne local într-un format versionat.",
    checkDiacritics: "Verifică diacriticele.",
    unavailable: "Acest exercițiu nu este disponibil momentan.",
    storageError: "Progresul nu a putut fi salvat. Încearcă din nou.",
  },
} as const;

export function DevelopmentLessonPanel({ locale, lesson }: { locale: Locale; lesson: Lesson }) {
  const copy = ui[locale];
  const storeRef = useRef<BrowserProgressStore | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [exerciseId, setExerciseId] = useState("");
  const [selectedChoiceId, setSelectedChoiceId] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const sessionId = useRef("");
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const store = new BrowserProgressStore(window.localStorage);
    storeRef.current = store;
    void store.load().then((state) => {
      setProgress(state);
      setPhase("idle");
    });
  }, []);

  const exercise = lesson.exercises.find(({ id }) => id === exerciseId);
  const supportsExercise = exercise?.type === "single_choice" || exercise?.type === "typed_answer";

  function startLesson() {
    if (!progress || busyRef.current) return;
    sessionId.current = crypto.randomUUID();
    setExerciseId(selectNextExercise(lesson.exercises, progress, () => new Date())?.id ?? "");
    setExerciseIndex(0);
    setSelectedChoiceId("");
    setTypedAnswer("");
    setFeedback(null);
    setPhase("active");
  }

  function createSubmission(): ExerciseSubmission | null {
    if (exercise?.type === "single_choice" && selectedChoiceId) {
      return { type: "single_choice", selectedChoiceIds: [selectedChoiceId] };
    }
    return exercise?.type === "typed_answer" && typedAnswer.trim() ? { type: "typed_answer", answer: typedAnswer } : null;
  }

  async function submitAnswer() {
    const store = storeRef.current;
    if (!exercise || !progress || !store || busyRef.current) return;
    const activeSession = sessionId.current;
    const catalog = { worlds: learningWorlds };
    const now = new Date();
    const clock = () => now;
    busyRef.current = true;
    setBusy(true);
    try {
      if (feedback?.correct) {
        const solvedIds = progress.educational.attempts.filter((attempt) =>
          attempt.sessionId === activeSession && attempt.score === 1).map(({ exerciseId }) => exerciseId);
        const upcoming = selectNextExercise(lesson.exercises, progress, clock, { excludedIds: solvedIds });
        if (upcoming) {
          setExerciseId(upcoming.id);
          setExerciseIndex(exerciseIndex + 1);
          setFeedback(null);
          setSelectedChoiceId("");
          setTypedAnswer("");
          return;
        }
        let completed = false;
        const next = await store.update((current) => {
          const result = completeEducationalLesson(current, lesson, activeSession, catalog, clock);
          completed = result.completed;
          return result.state;
        });
        setProgress(next);
        if (completed) setPhase("complete");
        else setFeedback({ correct: false, message: copy.unavailable });
        return;
      }
      const submission = createSubmission();
      if (!submission) return;
      const command = { attemptId: crypto.randomUUID(), sessionId: activeSession, exerciseId: exercise.id, submission };
      let response: ReturnType<typeof recordExerciseAttempt>["result"];
      const next = await store.update((current) => {
        const attempt = recordExerciseAttempt(current, lesson, command, catalog, clock);
        response = attempt.result;
        return attempt.state;
      });
      setProgress(next);
      const message = response?.feedback?.[locale] ?? copy.unavailable;
      setFeedback({
        correct: response?.correct ?? false,
        message: response?.spellingHint ? `${message} ${copy.checkDiacritics}` : message,
      });
    } catch {
      setFeedback({ correct: false, message: copy.storageError });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function resetProfile() {
    const store = storeRef.current;
    if (!store || busyRef.current) return;
    const state = await store.reset();
    setProgress(state); setPhase("idle"); setExerciseIndex(0); setFeedback(null);
    setSelectedChoiceId(""); setTypedAnswer("");
  }

  return (
    <main className="dev-shell">
      <header className="dev-header">
        <div>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
        </div>
        <nav aria-label="Language / Limbă" className="locale-switcher">
          <Link aria-current={locale === "hu" ? "page" : undefined} href="/hu">HU</Link>
          <Link aria-current={locale === "ro" ? "page" : undefined} href="/ro">RO</Link>
        </nav>
      </header>

      <section className="notice" role="note">{copy.warning}</section>

      <section className="progress-grid" aria-label="Development progress">
        <article><span>{copy.xp}</span><strong data-testid="xp-value">{progress?.learning.xp ?? 0}</strong></article>
        <article><span>{copy.bridge}</span><strong>{progress?.learning.bridgeUnits ?? 0}</strong></article>
        <article><span>{copy.regions}</span><strong>{progress?.learning.unlockedRegionIds.length ?? 0}</strong></article>
      </section>

      <section className="lesson-card" aria-busy={phase === "loading"}>
        <p className="world-label">Română de la 0 · {lesson.version}</p>
        <h2>{lesson.title[locale]}</h2>
        <p>{lesson.summary[locale]}</p>

        {phase === "loading" && <p role="status">…</p>}
        {phase === "idle" && <button className="primary-button" onClick={startLesson}>{copy.start}</button>}

        {phase === "active" && !supportsExercise && <p role="status">{copy.unavailable}</p>}
        {phase === "active" && supportsExercise && (
          <div className="exercise" data-testid={`exercise-${exerciseIndex + 1}`}>
            <p className="step-count">{exerciseIndex + 1} / {lesson.exercises.length}</p>
            <h3>{exercise.instruction[locale]}</h3>
            <p className="prompt">{exercise.prompt[locale]}</p>
            {exercise.type === "single_choice" ? (
              <fieldset>
                <legend className="sr-only">{exercise.instruction[locale]}</legend>
                <div className="choice-list">
                  {exercise.options.map((option) => (
                    <label className="choice" key={option.id}>
                      <input checked={selectedChoiceId === option.id} disabled={busy} name="answer" onChange={() => { setSelectedChoiceId(option.id); setFeedback(null); }} type="radio" />
                      <span>{option.text[locale]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <label className="typed-field">
                <span>{exercise.instruction[locale]}</span>
                <input autoComplete="off" disabled={busy} value={typedAnswer} onChange={(event) => { setTypedAnswer(event.target.value); setFeedback(null); }} />
              </label>
            )}
            {feedback && <p className={feedback.correct ? "feedback success" : "feedback error"} role="status">{feedback.message}</p>}
            <button className="primary-button" disabled={busy || (exercise.type === "single_choice" ? !selectedChoiceId : !typedAnswer.trim())} onClick={() => void submitAnswer()}>
              {feedback?.correct ? copy.next : copy.submit}
            </button>
          </div>
        )}

        {phase === "complete" && (
          <div className="completion" role="status">
            <h3>{copy.complete}</h3>
            <p>{copy.restored}</p>
            <button className="secondary-button" onClick={startLesson}>{copy.start}</button>
          </div>
        )}
      </section>

      <button className="reset-button" disabled={busy} onClick={() => void resetProfile()}>{copy.reset}</button>
    </main>
  );
}
