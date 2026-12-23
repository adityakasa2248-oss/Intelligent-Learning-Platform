import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BookOpen, Brain, CheckCircle2, Play, Target, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { StatCard } from '../components/StatCard';
import { MasteryBadge } from '../components/MasteryBadge';

export function StudentDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getStudentDashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleQuickStart = async (subjectId) => {
    try {
      const res = await api.startAssessment(subjectId);
      navigate(`/student/assessment/${res.assessment.id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading your learning dashboard...</div>;
  if (error) return <div className="p-6 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>;

  const { student, summary, subject_progress, concept_mastery, recent_assessments, progress_trend } = data;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Student Dashboard
          </span>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">Welcome, {student.full_name}</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Student ID: <span className="font-mono font-semibold text-slate-700">{student.id}</span> ·{' '}
            {student.grade_level}
          </p>
        </div>
        <Link
          to="/student/subjects"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
        >
          <Play className="w-4 h-4" />
          <span>Start Adaptive Assessment</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Questions Attempted"
          value={summary.questions_attempted}
          subtitle={`Across ${summary.subjects_attempted}/5 subjects`}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          title="Correct Answers"
          value={summary.correct_answers}
          subtitle={`${summary.overall_accuracy}% overall accuracy`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Incorrect Answers"
          value={summary.incorrect_answers}
          subtitle="Tracked for misconception patterns"
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="Avg Concept Mastery"
          value={`${summary.average_mastery}%`}
          subtitle={`${summary.concepts_practiced} concepts practiced`}
          icon={Brain}
          accent="violet"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Subject-Wise Accuracy</h3>
          <p className="text-xs text-slate-500 mb-4">Real-time accuracy across all five subjects</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subject_progress}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="accuracy" name="Accuracy (%)" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Learning Progress Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Running accuracy & BKT mastery across recent attempts</p>
          {progress_trend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Complete your first question to see your learning curve.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progress_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="attempt_index" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    name="Cumulative Accuracy (%)"
                    stroke="#059669"
                    fill="#d1fae5"
                  />
                  <Area
                    type="monotone"
                    dataKey="mastery_after"
                    name="Concept Mastery (%)"
                    stroke="#7c3aed"
                    fill="#ede9fe"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Subject Cards */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900">Available Subjects & Cycle Progress</h3>
          <Link to="/student/subjects" className="text-sm font-medium text-blue-600 hover:underline flex items-center gap-1">
            <span>Choose Topic</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subject_progress.map((sp) => (
            <div key={sp.subject_id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{sp.subject_name}</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    Cycle {sp.cycle_progress.cycle_number}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Questions completed: {sp.cycle_progress.questions_completed}/{sp.cycle_progress.total_questions} ·
                  Remaining: {sp.cycle_progress.remaining_questions}
                </p>
                <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{
                      width: `${
                        sp.cycle_progress.total_questions
                          ? (sp.cycle_progress.questions_completed / sp.cycle_progress.total_questions) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                  <span>Attempted: {sp.questions_attempted}</span>
                  <span>Accuracy: {sp.attempted ? `${sp.accuracy}%` : 'Not attempted'}</span>
                </div>
              </div>
              <button
                onClick={() => handleQuickStart(sp.subject_id)}
                className="mt-4 w-full py-2 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
              >
                Practice {sp.code}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Concept Mastery & Recent Assessments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">Concept-Wise Mastery</h3>
            <Link to="/student/mastery" className="text-xs font-semibold text-blue-600 hover:underline">
              View All
            </Link>
          </div>
          {concept_mastery.length === 0 ? (
            <p className="text-sm text-slate-500">No concepts assessed yet.</p>
          ) : (
            <div className="space-y-3">
              {concept_mastery.slice(0, 6).map((c) => (
                <div key={c.concept_id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{c.concept_name}</p>
                    <p className="text-xs text-slate-500">
                      {c.subject_name} · {c.correct_count}/{c.attempts_count} correct
                    </p>
                  </div>
                  <MasteryBadge probability={c.mastery_probability} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Assessment Activity</h3>
            <Link to="/student/history" className="text-xs font-semibold text-blue-600 hover:underline">
              Full History
            </Link>
          </div>
          {recent_assessments.length === 0 ? (
            <p className="text-sm text-slate-500">No assessments started yet.</p>
          ) : (
            <div className="space-y-3">
              {recent_assessments.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{a.subject_name}</p>
                    <p className="text-xs text-slate-500">
                      {a.questions_attempted} questions · {a.accuracy}% accuracy · {a.status}
                    </p>
                  </div>
                  <Link
                    to={
                      a.status === 'completed'
                        ? `/student/assessment/${a.id}/results`
                        : `/student/assessment/${a.id}`
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>{a.status === 'completed' ? 'Results' : 'Resume'}</span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
