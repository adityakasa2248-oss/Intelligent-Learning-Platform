import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { MasteryBadge } from '../components/MasteryBadge';

export function ConceptMasteryPage() {
  const [mastery, setMastery] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSubjects().then(setSubjects).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .getStudentMastery(selectedSubject || null)
      .then(setMastery)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedSubject]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Concept Mastery (BKT)</h2>
          <p className="text-sm text-slate-500 mt-1">
            Bayesian Knowledge Tracing estimates for every concept you have practiced.
          </p>
        </div>

        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        >
          <option value="">All Five Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="p-4 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>}

      {loading ? (
        <div className="p-8 text-slate-500">Loading concept mastery...</div>
      ) : mastery.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
          No concepts assessed yet for this selection. Start an assessment to build your mastery profile.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mastery.map((m) => (
            <div key={m.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-blue-600">{m.subject_name}</span>
                  <h3 className="font-semibold text-slate-900 mt-0.5">{m.concept_name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{m.topic_name}</p>
                </div>
                <MasteryBadge probability={m.mastery_probability} />
              </div>

              <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full"
                  style={{ width: `${Math.round(m.mastery_probability * 100)}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                <span>Responses: {m.attempts_count}</span>
                <span>
                  Correct: <strong className="text-emerald-600">{m.correct_count}</strong> · Incorrect:{' '}
                  <strong className="text-rose-600">{m.incorrect_count}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
