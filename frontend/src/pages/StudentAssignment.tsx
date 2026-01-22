import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { api } from '../api';

interface Problem {
  id: number;
  prompt: string;
  submitted: boolean;
  is_correct: boolean | null;
  student_answer: string | null;
}

interface AssignmentData {
  id: number;
  title: string;
  skill_id: number;
  skill_name: string;
  problems: Problem[];
}

export function StudentAssignment() {
  const { assignmentId } = useParams();
  const { user, logout } = useAuth();
  const [assignment, setAssignment] = useState<AssignmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{ is_correct: boolean; correct_answer: string; new_mastery?: number } | null>(null);

  const [hint, setHint] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);
  const [loadingExplanation, setLoadingExplanation] = useState(false);

  useEffect(() => {
    loadAssignment();
  }, [assignmentId]);

  const loadAssignment = async () => {
    try {
      const data = await api.getStudentAssignment(Number(assignmentId));
      setAssignment(data);
      const firstUnanswered = data.problems.findIndex((p: Problem) => !p.submitted);
      setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : data.problems.length - 1);
    } catch (err) {
      console.error('Failed to load assignment:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment || !answer.trim()) return;
    
    const problem = assignment.problems[currentIndex];
    if (problem.submitted) return;

    setSubmitting(true);
    setLastResult(null);
    setHint(null);
    setExplanation(null);

    try {
      const result = await api.submitAnswer(problem.id, answer.trim());
      setLastResult({ 
        is_correct: result.is_correct, 
        correct_answer: result.correct_answer || '',
        new_mastery: result.new_mastery 
      });
      
      setAssignment({
        ...assignment,
        problems: assignment.problems.map((p, i) =>
          i === currentIndex
            ? { ...p, submitted: true, is_correct: result.is_correct, student_answer: answer.trim() }
            : p
        )
      });
      setAnswer('');
    } catch (err) {
      console.error('Failed to submit:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGetHint = async () => {
    if (!assignment) return;
    const problem = assignment.problems[currentIndex];
    setLoadingHint(true);
    setHint(null);
    try {
      const res = await api.getHint(problem.id);
      setHint(res.hint_text);
    } catch (err) {
      setHint('Failed to get hint.');
    } finally {
      setLoadingHint(false);
    }
  };

  const handleGetExplanation = async () => {
    if (!assignment || !lastResult) return;
    const problem = assignment.problems[currentIndex];
    setLoadingExplanation(true);
    setExplanation(null);
    try {
      const res = await api.getExplanation(problem.id, problem.student_answer || '');
      setExplanation(res.explanation_text);
    } catch (err) {
      setExplanation('Failed to get explanation.');
    } finally {
      setLoadingExplanation(false);
    }
  };

  const goToNext = () => {
    if (!assignment) return;
    setLastResult(null);
    setHint(null);
    setExplanation(null);
    setAnswer('');
    if (currentIndex < assignment.problems.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const goToPrev = () => {
    setLastResult(null);
    setHint(null);
    setExplanation(null);
    setAnswer('');
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!assignment) {
    return <div className="p-8">Assignment not found</div>;
  }

  const currentProblem = assignment.problems[currentIndex];
  const completedCount = assignment.problems.filter(p => p.submitted).length;
  const correctCount = assignment.problems.filter(p => p.is_correct).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/student" className="text-blue-600 hover:underline">Home</Link>
            <span className="text-gray-400">/</span>
            <h1 className="text-xl font-bold text-gray-900">{assignment.title}</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">{user?.name}</span>
            <button onClick={logout} className="text-sm text-red-600 hover:underline">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>{assignment.skill_name}</span>
            <span>{completedCount} / {assignment.problems.length} complete ({correctCount} correct)</span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500"
              style={{ width: `${(completedCount / assignment.problems.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-gray-500">Problem {currentIndex + 1} of {assignment.problems.length}</span>
            <div className="flex gap-2">
              <button
                onClick={goToPrev}
                disabled={currentIndex === 0}
                className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200 disabled:opacity-50"
              >
                Prev
              </button>
              <button
                onClick={goToNext}
                disabled={currentIndex === assignment.problems.length - 1}
                className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>

          <div className="text-2xl font-medium text-gray-900 mb-6 p-4 bg-gray-50 rounded-lg">
            {currentProblem.prompt}
          </div>

          {currentProblem.submitted ? (
            <div>
              <div className={`p-4 rounded-lg mb-4 ${currentProblem.is_correct ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <p className={`font-medium ${currentProblem.is_correct ? 'text-green-700' : 'text-red-700'}`}>
                  {currentProblem.is_correct ? 'Correct!' : 'Incorrect'}
                </p>
                <p className="text-gray-600 mt-1">Your answer: {currentProblem.student_answer}</p>
                {!currentProblem.is_correct && lastResult && (
                  <p className="text-gray-600">Correct answer: {lastResult.correct_answer}</p>
                )}
                {lastResult?.new_mastery !== undefined && (
                  <p className="text-gray-500 text-sm mt-2">
                    Skill mastery: {Math.round(lastResult.new_mastery * 100)}%
                  </p>
                )}
              </div>

              {!currentProblem.is_correct && (
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={handleGetExplanation}
                    disabled={loadingExplanation}
                    className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50"
                  >
                    {loadingExplanation ? 'Loading...' : 'Explain Step-by-Step'}
                  </button>
                </div>
              )}

              {explanation && (
                <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 mb-4">
                  <h4 className="font-medium text-purple-900 mb-2">Explanation</h4>
                  <p className="text-purple-800 whitespace-pre-wrap">{explanation}</p>
                </div>
              )}

              {currentIndex < assignment.problems.length - 1 && (
                <button
                  onClick={goToNext}
                  className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Next Problem
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Answer</label>
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Enter your answer (e.g., 3/4 or 0.75)"
                  className="w-full px-4 py-3 text-lg border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              <div className="flex gap-2 mb-4">
                <button
                  type="submit"
                  disabled={submitting || !answer.trim()}
                  className="flex-1 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Answer'}
                </button>
                <button
                  type="button"
                  onClick={handleGetHint}
                  disabled={loadingHint}
                  className="px-4 py-3 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 disabled:opacity-50"
                >
                  {loadingHint ? '...' : 'Hint'}
                </button>
              </div>

              {hint && (
                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <h4 className="font-medium text-yellow-900 mb-2">Hint</h4>
                  <p className="text-yellow-800 whitespace-pre-wrap">{hint}</p>
                </div>
              )}
            </form>
          )}
        </div>

        {completedCount === assignment.problems.length && (
          <div className="mt-6 p-6 bg-green-50 rounded-lg border border-green-200 text-center">
            <h3 className="text-xl font-bold text-green-800 mb-2">Assignment Complete!</h3>
            <p className="text-green-700">You got {correctCount} out of {assignment.problems.length} correct.</p>
            <Link to="/student" className="inline-block mt-4 px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
              Back to Home
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
