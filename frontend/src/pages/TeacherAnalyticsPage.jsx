import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../services/api';

export function TeacherAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getClassAnalytics()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading class analytics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Subject & Concept Analytics</h2>
        <p className="text-sm text-slate-500 mt-1">
          Class-wide weakest concepts and most frequent misconception signals across assigned students.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Lowest Average Concept Mastery Across Class</h3>
        {data.weakest_concepts.length === 0 ? (
          <p className="text-sm text-slate-500">No concept mastery data recorded yet.</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weakest_concepts} layout="vertical" margin={{ left: 80 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis type="category" dataKey="concept_name" width={180} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="average_mastery" name="Avg Mastery (%)" fill="#7c3aed" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Recorded Misconception Signals</h3>
        {data.top_misconceptions.length === 0 ? (
          <p className="text-sm text-slate-500">No misconceptions recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {data.top_misconceptions.map((m) => (
              <div key={m.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {m.tag} <span className="text-xs font-normal text-slate-500">({m.confidence_label})</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{m.description}</p>
                </div>
                <Link
                  to={`/teacher/students/${m.student_id}`}
                  className="text-xs font-semibold text-blue-600 hover:underline shrink-0"
                >
                  Inspect {m.student_id}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
