import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Layers, Play } from 'lucide-react';
import { api } from '../services/api';

export function SubjectSelectionPage() {
  const [subjects, setSubjects] = useState([]);
  const [studentSubjects, setStudentSubjects] = useState({});
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getSubjects(), api.getStudentSubjects()])
      .then(([subjList, progList]) => {
        setSubjects(subjList);
        const map = {};
        progList.forEach((p) => {
          map[p.subject_id] = p;
        });
        setStudentSubjects(map);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleInspectTopics = async (subj) => {
    setSelectedSubject(subj);
    try {
      const res = await api.getSubjectTopics(subj.id);
      setTopics(res.topics);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleStart = async (subjectId, topicId = null) => {
    try {
      const res = await api.startAssessment(subjectId, topicId);
      navigate(`/student/assessment/${res.assessment.id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading five-subject catalog...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Subjects & Topic Selection</h2>
        <p className="text-sm text-slate-500 mt-1">
          Select any of the five subjects for a full adaptive assessment, or narrow to a specific grade/topic.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {subjects.map((subj) => {
          const prog = studentSubjects[subj.id];
          const cyc = prog?.cycle_progress;
          return (
            <div
              key={subj.id}
              className={`bg-white rounded-xl border p-5 shadow-sm flex flex-col justify-between transition-all ${
                selectedSubject?.id === subj.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="px-2.5 py-1 rounded-md text-xs font-bold text-white"
                    style={{ backgroundColor: subj.color }}
                  >
                    {subj.code}
                  </span>
                  <span className="text-xs text-slate-500">
                    {subj.question_count} questions · {subj.concept_count} concepts
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-3">{subj.name}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{subj.description}</p>

                {cyc && (
                  <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-600">
                    <div className="flex justify-between font-medium">
                      <span>Cycle {cyc.cycle_number}</span>
                      <span>
                        {cyc.questions_completed}/{cyc.total_questions} completed
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Remaining before cycle restart: {cyc.remaining_questions}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => handleStart(subj.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Adaptive</span>
                </button>
                <button
                  onClick={() => handleInspectTopics(subj)}
                  className="py-2 px-3 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Topics</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Topic Selection Drawer/Panel */}
      {selectedSubject && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {selectedSubject.name} — Topics & Concepts
              </h3>
              <p className="text-xs text-slate-500">
                Choose a grade-level topic to focus your adaptive session, or run all topics together.
              </p>
            </div>
            <button
              onClick={() => handleStart(selectedSubject.id)}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold"
            >
              Start Full {selectedSubject.code} Assessment
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topics.map((t) => (
              <div
                key={t.id}
                className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-600">{t.grade_level}</span>
                    <span className="text-xs text-slate-500">{t.question_count} questions</span>
                  </div>
                  <h4 className="font-semibold text-slate-900 mt-1">{t.name}</h4>
                  <p className="text-xs text-slate-500 mt-1">{t.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {t.concepts.map((c) => (
                      <span
                        key={c.id}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => handleStart(selectedSubject.id, t.id)}
                  className="mt-4 w-full py-2 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Practice This Topic</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
