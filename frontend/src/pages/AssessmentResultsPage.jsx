import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { MasteryBadge } from '../components/MasteryBadge';

export function AssessmentResultsPage() {
  const { assessmentId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAssessmentResult(assessmentId)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [assessmentId]);

  if (loading) return <div className="p-8 text-slate-500">Loading assessment results...</div>;
  if (error) return <div className="p-6 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>;

  const { assessment, attempts, concept_breakdown, cycle_progress } = data;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Assessment Summary
          </span>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">{assessment.subject_name}</h2>
          <p className="text-sm text-slate-500 mt-1">
            Assessment ID: <span className="font-mono">{assessment.id}</span> · Cycle {cycle_progress.cycle_number} (
            {cycle_progress.questions_completed}/{cycle_progress.total_questions} completed)
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/student/subjects"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>New Assessment</span>
          </Link>
          <Link
            to="/student/dashboard"
            className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
          >
            Dashboard
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Attempted</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{assessment.questions_attempted}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Correct</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{assessment.correct_answers}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Incorrect</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{assessment.incorrect_answers}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Accuracy</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{assessment.accuracy}%</p>
        </div>
      </div>

      {/* Concept Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Concept-Level Performance</h3>
        {concept_breakdown.length === 0 ? (
          <p className="text-sm text-slate-500">No questions were submitted in this session.</p>
        ) : (
          <div className="space-y-3">
            {concept_breakdown.map((c) => (
              <div key={c.concept_id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-800">{c.concept_name}</p>
                  <p className="text-xs text-slate-500">
                    Session score: {c.correct}/{c.attempted}
                  </p>
                </div>
                <MasteryBadge probability={c.mastery_probability} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attempt Review */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Question-by-Question Review</h3>
        <div className="space-y-3">
          {attempts.map((a) => (
            <div key={a.id} className="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono">{a.question_id}</span>
                  <span>·</span>
                  <span>{a.concept_name}</span>
                </div>
                <p className="text-sm font-medium text-slate-900 mt-1">{a.question_text}</p>
                <p className="text-xs text-slate-600 mt-1">
                  Your answer: <strong>{a.selected_option}</strong> · Correct: <strong>{a.correct_answer}</strong> ·
                  BKT Mastery: {Math.round(a.mastery_before * 100)}% → {Math.round(a.mastery_after * 100)}%
                </p>
              </div>
              {a.is_correct ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
