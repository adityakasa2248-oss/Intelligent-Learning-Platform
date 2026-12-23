import { useEffect, useState } from 'react';
import { api } from '../services/api';

export function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getStudentProfile()
      .then(setProfile)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading profile...</div>;

  const { student, subject_participation, assessment_history } = profile;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Personal Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500 uppercase">Full Name</p>
            <p className="font-semibold text-slate-900 mt-0.5">{student.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Student ID</p>
            <p className="font-mono font-semibold text-slate-900 mt-0.5">{student.id}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Email</p>
            <p className="font-medium text-slate-800 mt-0.5">{student.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Class / Grade</p>
            <p className="font-medium text-slate-800 mt-0.5">{student.grade_level}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Registration Date</p>
            <p className="font-medium text-slate-800 mt-0.5">
              {new Date(student.created_at).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Account Status</p>
            <p className="font-semibold text-emerald-600 capitalize mt-0.5">{student.status}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Subject Participation</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subject_participation.map((sp) => (
            <div key={sp.subject_id} className="p-3 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <p className="font-medium text-sm text-slate-900">{sp.subject_name}</p>
                <p className="text-xs text-slate-500">
                  {sp.attempted ? `${sp.questions_attempted} questions (${sp.accuracy}%)` : 'Not attempted'}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-600">
                Cycle {sp.cycle_progress.cycle_number}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          Assessment History ({assessment_history.length})
        </h3>
        {assessment_history.length === 0 ? (
          <p className="text-sm text-slate-500">No assessments taken yet.</p>
        ) : (
          <div className="space-y-2">
            {assessment_history.map((a) => (
              <div key={a.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0 text-sm">
                <div>
                  <span className="font-medium text-slate-900">{a.subject_name}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    {new Date(a.started_at).toLocaleDateString()}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-700">
                  {a.correct_answers}/{a.questions_attempted} ({a.accuracy}%)
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
