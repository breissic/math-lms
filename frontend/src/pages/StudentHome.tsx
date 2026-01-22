import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { api } from '../api';

interface AssignmentItem {
  id: number;
  title: string;
  skill_name: string;
  problem_count: number;
  completed_count: number;
  correct_count: number;
  created_at: string;
}

interface ProgressItem {
  skill_id: number;
  skill_name: string;
  mastery: number;
}

export function StudentHome() {
  const { user, logout } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [progress, setProgress] = useState<ProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [assignmentsRes, progressRes] = await Promise.all([
        api.getStudentAssignments(),
        api.getProgress()
      ]);
      setAssignments(assignmentsRes);
      setProgress(progressRes);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoining(true);
    setJoinError(null);
    try {
      await api.joinClass(joinCode.trim());
      setJoinCode('');
      setShowJoinModal(false);
      loadData();
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Failed to join class');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">Math LMS - Student</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">{user?.name}</span>
            <button onClick={logout} className="text-sm text-red-600 hover:underline">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6 flex justify-end">
          <button
            onClick={() => setShowJoinModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Join Class
          </button>
        </div>

        {showJoinModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Join a Class</h3>
              <form onSubmit={handleJoinClass}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Enter Join Code
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g., ABC123"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md uppercase"
                    autoFocus
                  />
                </div>
                {joinError && (
                  <p className="text-red-600 text-sm mb-4">{joinError}</p>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={joining || !joinCode.trim()}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                  >
                    {joining ? 'Joining...' : 'Join'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowJoinModal(false);
                      setJoinCode('');
                      setJoinError(null);
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">My Assignments</h2>
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : assignments.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow">
                <p className="text-gray-500">No assignments yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {assignments.map((a) => {
                  const isComplete = a.completed_count >= a.problem_count;
                  const progressPct = a.problem_count > 0 ? (a.completed_count / a.problem_count) * 100 : 0;
                  return (
                    <Link
                      key={a.id}
                      to={`/student/assignments/${a.id}`}
                      className="block p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{a.title}</h3>
                          <p className="text-sm text-gray-500">{a.skill_name}</p>
                        </div>
                        {isComplete ? (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                            Complete
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-medium rounded">
                            In Progress
                          </span>
                        )}
                      </div>
                      <div className="mt-4">
                        <div className="flex justify-between text-sm text-gray-600 mb-1">
                          <span>{a.completed_count} / {a.problem_count} problems</span>
                          <span>{a.correct_count} correct</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">My Progress</h2>
            <div className="bg-white rounded-lg shadow p-4">
              {progress.length === 0 ? (
                <p className="text-gray-500 text-sm">Complete assignments to track your progress.</p>
              ) : (
                <div className="space-y-4">
                  {progress.map((p) => (
                    <div key={p.skill_id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-700">{p.skill_name}</span>
                        <span className="text-gray-600">{Math.round(p.mastery * 100)}%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${p.mastery * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
