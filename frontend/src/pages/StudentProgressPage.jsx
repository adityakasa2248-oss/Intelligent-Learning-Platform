import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';

export function StudentProgressPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getStudentProgress()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading learning progress...</div>;
  if (error) return <div className="p-6 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>;

  const { subject_progress, progress_trend } = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Learning Progress</h2>
        <p className="text-sm text-slate-500 mt-1">
          Track your accuracy trends, subject-wise completion, and question cycles.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Cumulative Accuracy & Mastery Over Time</h3>
          {progress_trend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">No attempts yet.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progress_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="attempt_index" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy (%)" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="mastery_after" name="BKT Mastery (%)" stroke="#7c3aed" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Questions Attempted by Subject</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subject_progress}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="correct_answers" name="Correct" stackId="a" fill="#10b981" />
                <Bar dataKey="incorrect_answers" name="Incorrect" stackId="a" fill="#f43f5e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Subject-Wise Breakdown</h3>
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3 px-3">Subject</th>
              <th className="py-3 px-3">Attempted</th>
              <th className="py-3 px-3">Correct</th>
              <th className="py-3 px-3">Incorrect</th>
              <th className="py-3 px-3">Accuracy</th>
              <th className="py-3 px-3">Cycle Progress</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subject_progress.map((sp) => (
              <tr key={sp.subject_id}>
                <td className="py-3 px-3 font-medium text-slate-900">{sp.subject_name}</td>
                <td className="py-3 px-3">{sp.questions_attempted}</td>
                <td className="py-3 px-3 text-emerald-600 font-medium">{sp.correct_answers}</td>
                <td className="py-3 px-3 text-rose-600 font-medium">{sp.incorrect_answers}</td>
                <td className="py-3 px-3">{sp.attempted ? `${sp.accuracy}%` : 'Not attempted'}</td>
                <td className="py-3 px-3 text-xs text-slate-600">
                  Cycle {sp.cycle_progress.cycle_number}: {sp.cycle_progress.questions_completed}/
                  {sp.cycle_progress.total_questions}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
