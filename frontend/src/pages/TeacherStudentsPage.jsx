import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, GitCompare, Search } from 'lucide-react';
import { api } from '../services/api';
import { LearningStatusBadge } from '../components/MasteryBadge';

export function TeacherStudentsPage() {
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    grade: '',
    subject_id: '',
    learning_status: '',
    sort_by: 'full_name',
    sort_order: 'asc',
  });
  const [compareIds, setCompareIds] = useState([]);
  const [compareProfiles, setCompareProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSubjects().then(setSubjects).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .getAssignedStudents(filters)
      .then(setStudents)
      .finally(() => setLoading(false));
  }, [filters]);

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  useEffect(() => {
    if (compareIds.length === 2) {
      Promise.all(compareIds.map((id) => api.getTeacherStudentProfile(id)))
        .then(setCompareProfiles)
        .catch(() => setCompareProfiles([]));
    } else {
      setCompareProfiles([]);
    }
  }, [compareIds]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Student Management</h2>
          <p className="text-sm text-slate-500 mt-1">
            Search, filter, sort, compare any two students, and open complete diagnostic profiles.
          </p>
        </div>
        {compareIds.length > 0 && (
          <button
            onClick={() => setCompareIds([])}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Clear Comparison ({compareIds.length}/2 selected)
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by name, Student ID, or email..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={filters.grade}
          onChange={(e) => setFilters({ ...filters, grade: e.target.value })}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="">All Grades</option>
          {['Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'].map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          value={filters.subject_id}
          onChange={(e) => setFilters({ ...filters, subject_id: e.target.value })}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={filters.learning_status}
          onChange={(e) => setFilters({ ...filters, learning_status: e.target.value })}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Mastered / On Track">Mastered / On Track</option>
          <option value="Developing">Developing</option>
          <option value="Needs Attention">Needs Attention</option>
          <option value="Not Started">Not Started</option>
        </select>

        <div className="flex gap-1.5">
          <select
            value={filters.sort_by}
            onChange={(e) => setFilters({ ...filters, sort_by: e.target.value })}
            className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="full_name">Sort: Name</option>
            <option value="accuracy">Sort: Accuracy</option>
            <option value="questions_attempted">Sort: Attempts</option>
            <option value="latest_activity">Sort: Latest Activity</option>
            <option value="concept_mastery">Sort: Mastery</option>
          </select>
          <button
            onClick={() =>
              setFilters({ ...filters, sort_order: filters.sort_order === 'asc' ? 'desc' : 'asc' })
            }
            className="px-2.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50"
            title="Toggle sort direction"
          >
            <ArrowUpDown className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      {/* Comparison Panel */}
      {compareProfiles.length === 2 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-indigo-900 font-bold text-base mb-4">
            <GitCompare className="w-5 h-5 text-indigo-600" />
            <span>Side-by-Side Concept Gap Comparison</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {compareProfiles.map((p) => {
              const info = p.personal_information;
              const weak = p.concept_mastery.filter((c) => c.mastery_probability < 0.55);
              return (
                <div key={info.id} className="bg-white rounded-xl p-4 border border-indigo-100">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-bold text-slate-900">{info.full_name}</h4>
                    <span className="font-mono text-xs text-slate-500">{info.id}</span>
                  </div>
                  <p className="text-xs text-slate-600 mb-3">
                    Total Questions: {p.question_history.length} · Weak Concepts: {weak.length}
                  </p>
                  <div className="space-y-1.5">
                    {weak.length === 0 ? (
                      <p className="text-xs text-emerald-600">No weak concepts detected.</p>
                    ) : (
                      weak.slice(0, 5).map((c) => (
                        <div key={c.concept_id} className="flex justify-between text-xs">
                          <span className="text-slate-700 truncate pr-2">{c.concept_name}</span>
                          <span className="font-semibold text-rose-600">
                            {Math.round(c.mastery_probability * 100)}%
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="py-3 px-3">Compare</th>
              <th className="py-3 px-3">Student ID</th>
              <th className="py-3 px-3">Full Name</th>
              <th className="py-3 px-3">Email</th>
              <th className="py-3 px-3">Grade</th>
              <th className="py-3 px-3">Registered</th>
              <th className="py-3 px-3">Subjects</th>
              <th className="py-3 px-3">Attempted</th>
              <th className="py-3 px-3">Correct / Wrong</th>
              <th className="py-3 px-3">Accuracy</th>
              <th className="py-3 px-3">Latest Activity</th>
              <th className="py-3 px-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  Loading students...
                </td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  No students match the current filters.
                </td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(s.id)}
                      onChange={() => toggleCompare(s.id)}
                      aria-label={`Compare ${s.full_name}`}
                    />
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-600">{s.id}</td>
                  <td className="py-3 px-3">
                    <Link
                      to={`/teacher/students/${s.id}`}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      {s.full_name}
                    </Link>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">{s.email}</td>
                  <td className="py-3 px-3 text-xs">{s.grade_level}</td>
                  <td className="py-3 px-3 text-xs text-slate-500">
                    {new Date(s.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-3 text-center">{s.subjects_attempted_count}/5</td>
                  <td className="py-3 px-3 text-center font-medium">{s.questions_attempted}</td>
                  <td className="py-3 px-3 text-xs">
                    <span className="text-emerald-600 font-semibold">{s.correct_answers}</span> /{' '}
                    <span className="text-rose-600 font-semibold">{s.incorrect_answers}</span>
                  </td>
                  <td className="py-3 px-3 font-semibold">{s.accuracy}%</td>
                  <td className="py-3 px-3 text-xs text-slate-500">
                    {s.latest_assessment_date
                      ? new Date(s.latest_assessment_date).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="py-3 px-3">
                    <LearningStatusBadge status={s.learning_status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
