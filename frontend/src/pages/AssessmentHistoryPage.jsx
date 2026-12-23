import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../services/api';

export function AssessmentHistoryPage() {
  const [assessments, setAssessments] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [tab, setTab] = useState('assessments');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getStudentAssessments(), api.getStudentAttempts()])
      .then(([asm, att]) => {
        setAssessments(asm);
        setAttempts(att);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading assessment history...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Assessment & Question History</h2>
          <p className="text-sm text-slate-500 mt-1">Complete persistent record of your sessions and responses.</p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200 p-1">
          <button
            onClick={() => setTab('assessments')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              tab === 'assessments' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Assessments ({assessments.length})
          </button>
          <button
            onClick={() => setTab('attempts')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              tab === 'attempts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Questions ({attempts.length})
          </button>
        </div>
      </div>

      {tab === 'assessments' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Assessment ID</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Started</th>
                <th className="py-3 px-4">Questions</th>
                <th className="py-3 px-4">Accuracy</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assessments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No assessments recorded yet.
                  </td>
                </tr>
              ) : (
                assessments.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-mono text-xs">{a.id}</td>
                    <td className="py-3 px-4 font-medium">{a.subject_name}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {new Date(a.started_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">{a.questions_attempted}</td>
                    <td className="py-3 px-4">{a.accuracy}%</td>
                    <td className="py-3 px-4 capitalize">{a.status}</td>
                    <td className="py-3 px-4">
                      <Link
                        to={
                          a.status === 'completed'
                            ? `/student/assessment/${a.id}/results`
                            : `/student/assessment/${a.id}`
                        }
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        {a.status === 'completed' ? 'View Results' : 'Continue'}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Question</th>
                <th className="py-3 px-4">Subject / Concept</th>
                <th className="py-3 px-4">Selected</th>
                <th className="py-3 px-4">Correct</th>
                <th className="py-3 px-4">Cycle</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No question attempts recorded yet.
                  </td>
                </tr>
              ) : (
                attempts.map((att) => (
                  <tr key={att.id}>
                    <td className="py-3 px-4 max-w-md">
                      <span className="font-mono text-xs text-slate-400 block">{att.question_id}</span>
                      <span className="text-slate-800">{att.question_text}</span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-semibold text-slate-800 block">{att.subject_name}</span>
                      <span className="text-slate-500">{att.concept_name}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold">{att.selected_option}</td>
                    <td className="py-3 px-4 font-mono font-semibold">{att.correct_answer}</td>
                    <td className="py-3 px-4 text-xs">Cycle {att.cycle_number}</td>
                    <td className="py-3 px-4">
                      {att.is_correct ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="w-4 h-4" /> Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                          <XCircle className="w-4 h-4" /> Incorrect
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
