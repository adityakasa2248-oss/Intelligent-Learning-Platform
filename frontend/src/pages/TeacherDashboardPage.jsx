import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { api } from '../services/api';
import { StatCard } from '../components/StatCard';
import { LearningStatusBadge } from '../components/MasteryBadge';

export function TeacherDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getTeacherDashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading class overview...</div>;
  if (error) return <div className="p-6 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>;

  const {
    summary,
    subject_participation,
    students_requiring_attention,
    students_low_mastery,
    students_with_misconceptions,
    all_students,
  } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Teacher Dashboard
          </span>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">Class Diagnostic Overview</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Complete visibility into all assigned students, concept mastery, and misconception patterns.
          </p>
        </div>
        <Link
          to="/teacher/students"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
        >
          <Users className="w-4 h-4" />
          <span>Manage & Compare Students</span>
        </Link>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Assigned / Registered"
          value={`${summary.total_assigned_students} / ${summary.total_registered_students}`}
          subtitle="Assigned vs total registered"
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Active vs Not Started"
          value={`${summary.active_students} / ${summary.not_started_students}`}
          subtitle="Students with >= 1 attempt"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Assessment Attempts"
          value={summary.total_assessment_attempts}
          subtitle={`${summary.total_question_attempts} total questions answered`}
          icon={ClipboardCheck}
          accent="violet"
        />
        <StatCard
          title="Overall Class Accuracy"
          value={`${summary.overall_class_performance}%`}
          subtitle={`${summary.students_requiring_attention} requiring attention`}
          icon={Award}
          accent="amber"
        />
      </div>

      {/* Secondary Alert KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Low Concept Mastery"
          value={summary.students_low_concept_mastery}
          subtitle="Students with concept BKT < 50%"
          icon={BookOpen}
          accent="amber"
        />
        <StatCard
          title="Repeated Misconceptions"
          value={summary.students_repeated_misconceptions}
          subtitle="Students with 2+ error patterns"
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Not Started"
          value={summary.not_started_students}
          subtitle="Students yet to begin assessments"
          icon={UserX}
          accent="slate"
        />
      </div>

      {/* Subject Participation Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-1">Subject-Wise Class Participation & Accuracy</h3>
        <p className="text-xs text-slate-500 mb-4">Total question attempts and accuracy across all five subjects</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subject_participation}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="subject_name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="total_attempts" name="Total Attempts" fill="#2563eb" radius={[6, 6, 0, 0]} />
              <Bar dataKey="accuracy" name="Accuracy (%)" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Attention & Diagnostic Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-3">
            Students Requiring Additional Attention ({students_requiring_attention.length})
          </h3>
          {students_requiring_attention.length === 0 ? (
            <p className="text-sm text-slate-500">No students currently flagged for urgent attention.</p>
          ) : (
            <div className="space-y-3">
              {students_requiring_attention.map((s) => (
                <Link
                  key={s.id}
                  to={`/teacher/students/${s.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-rose-100 bg-rose-50/40 hover:bg-rose-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.full_name}</p>
                    <p className="text-xs text-slate-600">
                      {s.id} · Accuracy: {s.accuracy}% · Avg Mastery: {Math.round(s.average_mastery * 100)}%
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-rose-600" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-3">
            Low Mastery & Repeated Misconception Watchlist
          </h3>
          <div className="space-y-2 text-sm">
            {all_students.map((s) => (
              <Link
                key={s.id}
                to={`/teacher/students/${s.id}`}
                className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors"
              >
                <div>
                  <span className="font-medium text-slate-900">{s.full_name}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    ({s.low_mastery_concepts_count} low concepts · {s.repeated_misconceptions_count} patterns)
                  </span>
                </div>
                <LearningStatusBadge status={s.learning_status} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
