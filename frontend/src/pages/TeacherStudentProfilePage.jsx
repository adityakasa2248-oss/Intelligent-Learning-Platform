import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
import { AlertTriangle, ArrowLeft, CheckCircle2, Download, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { MasteryBadge } from '../components/MasteryBadge';

export function TeacherStudentProfilePage() {
  const { studentId } = useParams();
  const [profile, setProfile] = useState(null);
  const [selectedConceptId, setSelectedConceptId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .getTeacherStudentProfile(studentId)
      .then((res) => {
        setProfile(res);
        if (res.concept_mastery.length > 0) {
          setSelectedConceptId(res.concept_mastery[0].concept_id);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleExportCsv = async () => {
    try {
      const csvText = await api.exportStudentCsv(studentId);
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${studentId}_report.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading complete student profile...</div>;
  if (error) return <div className="p-6 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>;

  const {
    personal_information: info,
    subject_performance,
    concept_mastery,
    misconception_report,
    question_history,
    assessment_history,
    learning_progress,
  } = profile;

  const activeConcept = concept_mastery.find((c) => c.concept_id === selectedConceptId);
  const conceptProgression = (activeConcept?.history || []).map((h, i) => ({
    step: i + 1,
    mastery_pct: Math.round(h.mastery_after * 100),
    question_id: h.question_id,
  }));

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/teacher/students"
            className="p-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{info.full_name}</h2>
            <p className="text-xs text-slate-500 font-mono">
              {info.id} · {info.email} · {info.grade_level}
            </p>
          </div>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>Export Student Report (CSV)</span>
        </button>
      </div>

      {/* A. PERSONAL INFORMATION */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-3">A. Personal Information</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Student ID</p>
            <p className="font-mono font-semibold text-slate-900">{info.id}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="font-semibold text-slate-900">{info.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="text-slate-800 truncate">{info.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Class / Grade</p>
            <p className="text-slate-800">{info.grade_level}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Account Created</p>
            <p className="text-slate-800">{new Date(info.created_at).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Account Status</p>
            <p className="font-semibold text-emerald-600 capitalize">{info.status}</p>
          </div>
        </div>
      </section>

      {/* B. SUBJECT-WISE PERFORMANCE */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-semibold text-slate-900 mb-3">B. Subject-Wise Performance (All 5 Subjects)</h3>
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Subject</th>
              <th className="py-2.5 px-3">Attempted</th>
              <th className="py-2.5 px-3">Correct / Incorrect</th>
              <th className="py-2.5 px-3">Accuracy</th>
              <th className="py-2.5 px-3">Topics / Concepts</th>
              <th className="py-2.5 px-3">Cycle Progress</th>
              <th className="py-2.5 px-3">Latest Assessment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subject_performance.map((sp) => (
              <tr key={sp.subject_id}>
                <td className="py-3 px-3 font-semibold text-slate-900">{sp.subject_name}</td>
                <td className="py-3 px-3">{sp.attempted ? sp.questions_attempted : 'Not attempted'}</td>
                <td className="py-3 px-3">
                  {sp.attempted ? (
                    <span>
                      <span className="text-emerald-600 font-semibold">{sp.correct_answers}</span> /{' '}
                      <span className="text-rose-600 font-semibold">{sp.incorrect_answers}</span>
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="py-3 px-3 font-semibold">{sp.attempted ? `${sp.accuracy}%` : 'Not attempted'}</td>
                <td className="py-3 px-3 text-xs text-slate-600">
                  {sp.attempted
                    ? `${sp.topics_attempted.length} topics · ${sp.concepts_attempted.length} concepts`
                    : 'Not attempted'}
                </td>
                <td className="py-3 px-3 text-xs font-mono">
                  Cycle {sp.cycle_progress.cycle_number} ({sp.cycle_progress.questions_completed}/
                  {sp.cycle_progress.total_questions})
                </td>
                <td className="py-3 px-3 text-xs text-slate-500">
                  {sp.latest_assessment_date ? new Date(sp.latest_assessment_date).toLocaleString() : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* C. CONCEPT-WISE MASTERY */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">C. Concept-Wise Mastery (BKT)</h3>
          {concept_mastery.length > 0 && (
            <select
              value={selectedConceptId}
              onChange={(e) => setSelectedConceptId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {concept_mastery.map((c) => (
                <option key={c.concept_id} value={c.concept_id}>
                  Progression: {c.concept_name}
                </option>
              ))}
            </select>
          )}
        </div>

        {concept_mastery.length === 0 ? (
          <p className="text-sm text-slate-500">No concepts attempted yet.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
              {concept_mastery.map((cm) => (
                <div
                  key={cm.concept_id}
                  onClick={() => setSelectedConceptId(cm.concept_id)}
                  className={`p-3 rounded-lg border cursor-pointer flex items-center justify-between gap-3 ${
                    selectedConceptId === cm.concept_id
                      ? 'border-blue-500 bg-blue-50/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{cm.concept_name}</p>
                    <p className="text-xs text-slate-500">
                      {cm.subject_name} · {cm.attempts_count} responses ({cm.correct_count}✓ / {cm.incorrect_count}✗)
                    </p>
                  </div>
                  <MasteryBadge probability={cm.mastery_probability} />
                </div>
              ))}
            </div>

            <div className="border border-slate-200 rounded-xl p-4">
              <h4 className="text-xs font-semibold uppercase text-slate-500 mb-3">
                Mastery Progression: {activeConcept?.concept_name}
              </h4>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={conceptProgression}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="step" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="mastery_pct"
                      name="BKT Mastery (%)"
                      stroke="#7c3aed"
                      strokeWidth={2.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* D. MISCONCEPTION REPORT */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-1">D. Misconception Report</h3>
        <p className="text-xs text-slate-500 mb-4">
          Single incorrect answers are marked as emerging signals; confirmed patterns require 3+ repeated errors.
        </p>
        {misconception_report.length === 0 ? (
          <p className="text-sm text-slate-500">No misconception tags triggered yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {misconception_report.map((mr) => (
              <div
                key={mr.id}
                className={`p-4 rounded-xl border ${
                  mr.is_confirmed
                    ? 'border-rose-200 bg-rose-50/50'
                    : 'border-amber-200 bg-amber-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-600">
                      {mr.subject_name} · {mr.concept_name}
                    </span>
                    <h4 className="font-semibold text-slate-900 text-sm mt-0.5">{mr.tag}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      mr.is_confirmed ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {mr.confidence_label}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-2">{mr.description}</p>
                <div className="mt-3 pt-2 border-t border-black/5 text-xs text-slate-600">
                  Questions:{' '}
                  {mr.evidence_details.map((ev) => `${ev.question_id} (opt ${ev.selected_option})`).join(', ')}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* G. LEARNING PROGRESS CHARTS & GAPS */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h3 className="text-base font-semibold text-slate-900">G. Learning Progress & Conceptual Gaps</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold uppercase text-slate-500 mb-3">Accuracy & Mastery Trend</h4>
            {learning_progress.accuracy_trend.length === 0 ? (
              <p className="text-sm text-slate-400">No trend data yet.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={learning_progress.accuracy_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="attempt_number" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="accuracy" name="Accuracy (%)" stroke="#2563eb" strokeWidth={2} />
                    <Line type="monotone" dataKey="mastery_after" name="BKT Mastery (%)" stroke="#059669" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase text-slate-500 mb-3">
              Concepts Requiring Improvement ({learning_progress.concepts_requiring_improvement.length})
            </h4>
            {learning_progress.concepts_requiring_improvement.length === 0 ? (
              <p className="text-sm text-slate-500">No low-mastery concepts currently detected.</p>
            ) : (
              <div className="space-y-2">
                {learning_progress.concepts_requiring_improvement.map((c) => (
                  <div key={c.concept_id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-medium text-slate-800">
                      {c.subject_name}: {c.concept_name}
                    </span>
                    <MasteryBadge probability={c.mastery_probability} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* F. ASSESSMENT HISTORY */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          F. Assessment History ({assessment_history.length})
        </h3>
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2 px-3">Assessment ID</th>
              <th className="py-2 px-3">Subject</th>
              <th className="py-2 px-3">Start Date</th>
              <th className="py-2 px-3">Completion</th>
              <th className="py-2 px-3">Attempted</th>
              <th className="py-2 px-3">Correct / Incorrect</th>
              <th className="py-2 px-3">Accuracy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {assessment_history.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-500">
                  No assessments recorded.
                </td>
              </tr>
            ) : (
              assessment_history.map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 px-3 font-mono text-xs">{a.id}</td>
                  <td className="py-2.5 px-3 font-medium">{a.subject_name}</td>
                  <td className="py-2.5 px-3 text-xs">{new Date(a.started_at).toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-xs">
                    {a.completed_at ? new Date(a.completed_at).toLocaleString() : 'In progress'}
                  </td>
                  <td className="py-2.5 px-3">{a.questions_attempted}</td>
                  <td className="py-2.5 px-3 text-xs">
                    {a.correct_answers} / {a.incorrect_answers}
                  </td>
                  <td className="py-2.5 px-3 font-semibold">{a.accuracy}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* E. COMPLETE QUESTION HISTORY */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          E. Complete Question History ({question_history.length})
        </h3>
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2 px-3">QID</th>
              <th className="py-2 px-3">Subject / Topic / Concept</th>
              <th className="py-2 px-3">Question</th>
              <th className="py-2 px-3">Selected</th>
              <th className="py-2 px-3">Correct</th>
              <th className="py-2 px-3">Status</th>
              <th className="py-2 px-3">Cycle</th>
              <th className="py-2 px-3">Date & Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {question_history.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-6 text-center text-slate-500">
                  No question attempts recorded.
                </td>
              </tr>
            ) : (
              question_history.map((qh) => (
                <tr key={qh.id}>
                  <td className="py-2.5 px-3 font-mono text-xs">{qh.question_id}</td>
                  <td className="py-2.5 px-3 text-xs">
                    <span className="font-semibold text-slate-900 block">{qh.subject_name}</span>
                    <span className="text-slate-500 block">{qh.topic_name}</span>
                    <span className="text-indigo-600">{qh.concept_name}</span>
                  </td>
                  <td className="py-2.5 px-3 text-xs max-w-xs">{qh.question_text}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold">{qh.selected_option}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold">{qh.correct_answer}</td>
                  <td className="py-2.5 px-3">
                    {qh.is_correct ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600" />
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-xs">{qh.cycle_number}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500">
                    {new Date(qh.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
