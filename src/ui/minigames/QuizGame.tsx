import { useEffect, useRef, useState, type JSX } from 'react';
import { MINIGAMES } from '../../config/game';
import { t } from '../../i18n';
import {
  advanceQuiz,
  answerQuiz,
  createQuiz,
  currentQuestion,
  quizDone,
  quizScore,
  type QuizState,
} from './quiz';
import { useTicker } from './useTicker';

/** Fikri's study group: pick the right answer to each sum before time runs out. */
export function QuizGame({ onDone }: { readonly onDone: (score: number) => void }): JSX.Element {
  const [game, setGame] = useState<QuizState>(() => createQuiz(Math.random));
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const reported = useRef(false);
  const done = quizDone(game);

  useTicker((dt) => setGame((s) => advanceQuiz(s, dt)), !done);

  useEffect(() => {
    if (!done || reported.current) return;
    reported.current = true;
    onDone(quizScore(game));
  }, [done, game, onDone]);

  const q = currentQuestion(game);
  const total = game.questions.length;
  const left = Math.max(0, 1 - game.time / MINIGAMES.quiz.seconds);
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-center text-sm text-ink-soft">{t('jobs.quiz.hint')}</p>
      <p className="font-bold">
        {t('jobs.quiz.question', { n: Math.min(total, game.answers.length + 1), total })}
      </p>
      <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-cream-dark" aria-hidden>
        <div className="h-full bg-teal" style={{ width: `${left * 100}%` }} />
      </div>
      {q && (
        <>
          <p className="rounded-2xl bg-white px-6 py-4 text-4xl font-extrabold shadow-sm">
            {q.a} {q.op} {q.b} = ?
          </p>
          <div className="grid w-full max-w-xs grid-cols-2 gap-2">
            {q.choices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => {
                  const result = answerQuiz(game, choice);
                  setGame(result.state);
                  setFeedback(result.correct);
                }}
                className="min-h-14 rounded-2xl bg-teal text-2xl font-extrabold text-cream shadow-md active:scale-95"
              >
                {choice}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="h-6 font-extrabold" aria-live="polite">
        {feedback === null ? '' : feedback ? t('jobs.quiz.correct') : t('jobs.quiz.wrong')}
      </p>
    </div>
  );
}
