import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Flag, Sparkles, XCircle } from 'lucide-react';
import { api } from '../services/api';

export function AssessmentInterfacePage() {
  const { assessmentId } = useParams();
  const navigate = useNavigate();

  const [questionData, setQuestionData] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const questionStartRef = useRef(Date.now());

  const loadNextQuestion = useCallback(async () => {
    setLoading(true);
    setError('');
    setSelectedOption('');
    setFeedback(null);
    try {
      const res = await api.getNextQuestion(assessmentId);
      setQuestionData(res);
      questionStartRef.current = Date.now();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [assessmentId]);

  useEffect(() => {
    loadNextQuestion();
  }, [loadNextQuestion]);

  const handleSubmitAnswer = async () => {
    if (!selectedOption || !questionData) return;
    setSubmitting(true);
    setError('');
    try {
      const elapsed = Date.now() - questionStartRef.current;
      const res = await api.submitAnswer({
        assessment_id: assessmentId,
        question_id: questionData.question.id,
        selected_option: selectedOption,
        response_time_ms: elapsed,
      });
      setFeedback(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishAssessment = async () => {
    try {
      await api.completeAssessment(assessmentId);
      navigate(`/student/assessment/${assessmentId}/results`);
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Selecting most informative next question via EIG...</div>;
  if (error && !questionData) {
    return <div className="p-6 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{error}</div>;
  }

  const { question, adaptive_diagnostics, cycle_progress } = questionData;
  const activeCycle = feedback?.cycle_progress || cycle_progress;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Bar: Subject, Cycle, Finish */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              {question.subject_name}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-600">{question.grade_level}</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 mt-0.5">{question.topic_name}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              Cycle {activeCycle.cycle_number}: {activeCycle.questions_completed}/{activeCycle.total_questions}
            </p>
            <p className="text-[11px] text-slate-500">Remaining: {activeCycle.remaining_questions}</p>
          </div>
          <button
            onClick={handleFinishAssessment}
            className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Finish & View Results</span>
          </button>
        </div>
      </div>

      {/* Adaptive Engine Telemetry Pill */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-900">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            Concept: <strong>{question.concept_name}</strong> ({question.difficulty})
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-indigo-700">
          <span>EIG: {adaptive_diagnostics.eig}</span>
          <span>P(correct): {Math.round(adaptive_diagnostics.predicted_p_correct * 100)}%</span>
          <span>BKT P(L): {Math.round(adaptive_diagnostics.concept_mastery_before * 100)}%</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
      )}

      {/* Question Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <span>Question ID: {question.id}</span>
          <span>{question.source_reference}</span>
        </div>

        <h2 className="text-lg font-semibold text-slate-900 leading-snug mb-5">{question.question_text}</h2>

        <div className="space-y-3">
          {Object.entries(question.options).map(([key, text]) => {
            const isSelected = selectedOption === key;
            const isSubmitted = Boolean(feedback);
            const isCorrectOpt = feedback?.correct_answer === key;
            const isWrongSelected = isSubmitted && isSelected && !feedback.is_correct;

            let btnStyle = 'border-slate-200 hover:border-blue-400 hover:bg-blue-50/40';
            if (isSelected && !isSubmitted) {
              btnStyle = 'border-blue-600 bg-blue-50 ring-2 ring-blue-100';
            } else if (isSubmitted && isCorrectOpt) {
              btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900';
            } else if (isWrongSelected) {
              btnStyle = 'border-rose-500 bg-rose-50 text-rose-900';
            }

            return (
              <button
                key={key}
                type="button"
                disabled={isSubmitted}
                onClick={() => setSelectedOption(key)}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${btnStyle}`}
              >
                <span className="w-7 h-7 rounded-full border border-current flex items-center justify-center text-xs font-bold shrink-0">
                  {key}
                </span>
                <span className="text-sm font-medium pt-0.5">{text}</span>
              </button>
            );
          })}
        </div>

        {!feedback ? (
          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSubmitAnswer}
              disabled={!selectedOption || submitting}
              className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {submitting ? 'Evaluating...' : 'Submit Answer'}
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {/* Feedback Banner */}
            <div
              className={`p-4 rounded-xl border ${
                feedback.is_correct
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {feedback.is_correct ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Correct Answer!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-600" />
                    <span>Incorrect — Correct Answer: Option {feedback.correct_answer}</span>
                  </>
                )}
              </div>
              <p className="text-sm mt-2 leading-relaxed">{feedback.explanation}</p>
              <div className="mt-3 pt-3 border-t border-black/10 text-xs flex flex-wrap gap-4">
                <span>
                  Concept: <strong>{feedback.concept_name}</strong>
                </span>
                <span>
                  BKT Mastery: <strong>{Math.round(feedback.bkt_update.p_l_before * 100)}%</strong> →{' '}
                  <strong>{Math.round(feedback.bkt_update.p_l_after * 100)}%</strong>
                </span>
              </div>
            </div>

            {feedback.cycle_restarted && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
                You completed all questions in this subject cycle! Cycle {feedback.cycle_progress.cycle_number} has
                started automatically with your BKT mastery preserved.
              </div>
            )}

            {feedback.misconception_signal && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Concept Note: </span>
                  <span>{feedback.misconception_signal.description}</span>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={handleFinishAssessment}
                className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm font-medium text-slate-700"
              >
                Finish Assessment
              </button>
              <button
                onClick={loadNextQuestion}
                className="px-6 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
              >
                <span>Next Question</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
