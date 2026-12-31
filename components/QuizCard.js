"use client";

import { useState } from "react";

export default function QuizCard({ questions, onClose }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  if (!questions || questions.length === 0) return null;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.answerIndex ? 1 : 0),
    0
  );

  return (
    <section
      aria-label="Comprehension check"
      className="mt-8 rounded-2xl border border-sky-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Quick Check</h2>
          <p className="mt-1 text-sm text-slate-600">
            A few gentle questions to help check what you just read.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          Hide
        </button>
      </div>

      <div className="mt-6 space-y-6">
        {questions.map((q, qIdx) => {
          const picked = answers[qIdx];
          return (
            <fieldset key={qIdx} className="space-y-2.5">
              <legend className="text-base font-semibold text-slate-900">
                {qIdx + 1}. {q.question}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, oIdx) => {
                  const isSelected = picked === oIdx;
                  const isCorrect = oIdx === q.answerIndex;
                  let classes =
                    "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100";

                  if (submitted) {
                    if (isCorrect) {
                      classes = "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold";
                    } else if (isSelected && !isCorrect) {
                      classes = "border-rose-500 bg-rose-50 text-rose-950";
                    }
                  } else if (isSelected) {
                    classes = "border-sky-700 bg-sky-50 text-sky-950 font-semibold";
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                      className={`rounded-xl border px-4 py-3 text-left text-sm transition ${classes}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
        {submitted ? (
          <p className="text-base font-semibold text-slate-900">
            You got {correctCount} out of {questions.length} right.
          </p>
        ) : (
          <p className="text-sm text-slate-600">
            {answeredCount} of {questions.length} answered
          </p>
        )}

        <div className="flex gap-2">
          {submitted ? (
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
              }}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Try again
            </button>
          ) : (
            <button
              type="button"
              disabled={answeredCount < questions.length}
              onClick={() => setSubmitted(true)}
              className="rounded-xl bg-sky-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Check answers
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
