import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { api } from '../api';

interface Student {
  id: number;
  name: string;
  email: string;
  avg_mastery: number;
}

interface AssignmentItem {
  id: number;
  title: string;
  skill_name: string;
  problem_count: number;
  created_at: string;
}

interface ProblemStat {
  id: number;
  prompt: string;
  correct_answer: string;
  total_submissions: number;
  correct_submissions: number;
}

interface AssignmentDetails {
  id: number;
  title: string;
  skill_name: string;
  problems: ProblemStat[];
}

interface StudentSubmission {
  id: number;
  prompt: string;
  answer: string;
  is_correct: boolean;
  created_at: string;
}

interface StudentDetails {
  id: number;
  name: string;
  email: string;
  skills: { skill_id: number; skill_name: string; mastery: number }[];
  recent_submissions: StudentSubmission[];
}

interface Skill {
  id: number;
  name: string;
  description: string;
}

interface ClassData {
  id: number;
  name: string;
  join_code: string;
  students: Student[];
  assignments: AssignmentItem[];
}

export function TeacherClass() {
  const { classId } = useParams();
  const { user, logout } = useAuth();
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newSkillId, setNewSkillId] = useState<number>(1);
  const [newProblemCount, setNewProblemCount] = useState(5);
  const [creating, setCreating] = useState(false);
  const [expandedAssignment, setExpandedAssignment] = useState<number | null>(null);
  const [assignmentDetails, setAssignmentDetails] = useState<AssignmentDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [expandedStudent, setExpandedStudent] = useState<number | null>(null);
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null);
  const [loadingStudentDetails, setLoadingStudentDetails] = useState(false);

  useEffect(() => {
    loadData();
  }, [classId]);

  const loadData = async () => {
    try {
      const [classRes, skillsRes] = await Promise.all([
        api.getClass(Number(classId)),
        api.getSkills()
      ]);
      setClassData(classRes);
      setSkills(skillsRes);
    } catch (err) {
      console.error('Failed to load class:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      await api.createAssignment(Number(classId), newTitle.trim(), newSkillId, newProblemCount);
      setNewTitle('');
      setShowCreateAssignment(false);
      loadData();
    } catch (err) {
      console.error('Failed to create assignment:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleGetAiSummary = async (student: Student) => {
    setSelectedStudent(student);
    setAiSummary(null);
    setLoadingSummary(true);
    try {
      const res = await api.getStudentSummary(student.id);
      setAiSummary(res.summary_text || 'No summary available.');
    } catch (err) {
      setAiSummary('Failed to get AI summary.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleToggleAssignment = async (assignmentId: number) => {
    if (expandedAssignment === assignmentId) {
      setExpandedAssignment(null);
      setAssignmentDetails(null);
      return;
    }
    setExpandedAssignment(assignmentId);
    setLoadingDetails(true);
    setAssignmentDetails(null);
    try {
      const details = await api.getAssignment(assignmentId);
      setAssignmentDetails(details);
    } catch (err) {
      console.error('Failed to load assignment details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleToggleStudent = async (studentId: number) => {
    if (expandedStudent === studentId) {
      setExpandedStudent(null);
      setStudentDetails(null);
      return;
    }
    setExpandedStudent(studentId);
    setLoadingStudentDetails(true);
    setStudentDetails(null);
    try {
      const details = await api.getStudent(studentId);
      setStudentDetails(details);
    } catch (err) {
      console.error('Failed to load student details:', err);
    } finally {
      setLoadingStudentDetails(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!classData) {
    return <div className="p-8">Class not found</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/teacher" className="text-blue-600 hover:underline">Dashboard</Link>
            <span className="text-gray-400">/</span>
            <h1 className="text-xl font-bold text-gray-900">{classData.name}</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">{user?.name}</span>
            <button onClick={logout} className="text-sm text-red-600 hover:underline">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6 p-4 bg-white rounded-lg shadow">
          <p className="text-sm text-gray-500">Join Code: <span className="font-mono font-bold text-lg">{classData.join_code}</span></p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Students ({classData.students.length})</h2>
            </div>
            {classData.students.length === 0 ? (
              <p className="text-gray-500 bg-white p-4 rounded-lg shadow">No students enrolled yet.</p>
            ) : (
              <div className="space-y-3">
                {classData.students.map((s) => (
                  <div key={s.id} className="bg-white rounded-lg shadow">
                    <button
                      onClick={() => handleToggleStudent(s.id)}
                      className="w-full p-4 text-left hover:bg-gray-50 flex justify-between items-center"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{s.name}</div>
                        <div className="text-sm text-gray-500">{s.email}</div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500"
                              style={{ width: `${s.avg_mastery * 100}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">{Math.round(s.avg_mastery * 100)}%</span>
                        </div>
                        <span className="text-gray-400">
                          {expandedStudent === s.id ? '−' : '+'}
                        </span>
                      </div>
                    </button>
                    {expandedStudent === s.id && (
                      <div className="border-t border-gray-200 p-4">
                        {loadingStudentDetails ? (
                          <p className="text-gray-500 text-sm">Loading...</p>
                        ) : studentDetails ? (
                          <div className="space-y-4">
                            <div className="flex gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleGetAiSummary(s);
                                }}
                                className="text-sm text-blue-600 hover:underline"
                              >
                                Get AI Summary
                              </button>
                            </div>
                            {studentDetails.skills.length > 0 && (
                              <div>
                                <p className="text-sm font-medium text-gray-700 mb-2">Skills</p>
                                <div className="space-y-2">
                                  {studentDetails.skills.map((sk) => (
                                    <div key={sk.skill_id} className="flex items-center gap-2">
                                      <span className="text-sm text-gray-600 w-48 truncate">{sk.skill_name}</span>
                                      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-green-500"
                                          style={{ width: `${sk.mastery * 100}%` }}
                                        />
                                      </div>
                                      <span className="text-xs text-gray-500">{Math.round(sk.mastery * 100)}%</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-2">Recent Submissions</p>
                              {studentDetails.recent_submissions.length === 0 ? (
                                <p className="text-sm text-gray-500">No submissions yet.</p>
                              ) : (
                                <div className="space-y-2">
                                  {studentDetails.recent_submissions.map((sub) => (
                                    <div key={sub.id} className="p-2 bg-gray-50 rounded-md flex justify-between items-center">
                                      <div className="flex-1">
                                        <p className="text-sm text-gray-800">{sub.prompt}</p>
                                        <p className="text-xs text-gray-500">Answer: {sub.answer}</p>
                                      </div>
                                      <span className={`px-2 py-1 text-xs rounded ${sub.is_correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {sub.is_correct ? 'Correct' : 'Incorrect'}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-sm">Failed to load details.</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {selectedStudent && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-blue-900">AI Summary: {selectedStudent.name}</h3>
                  <button onClick={() => setSelectedStudent(null)} className="text-blue-600 hover:underline text-sm">Close</button>
                </div>
                {loadingSummary ? (
                  <p className="text-blue-700">Generating AI summary...</p>
                ) : (
                  <p className="text-blue-800 whitespace-pre-wrap">{aiSummary}</p>
                )}
              </div>
            )}
          </section>

          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Assignments ({classData.assignments.length})</h2>
              <button
                onClick={() => setShowCreateAssignment(true)}
                className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
              >
                New Assignment
              </button>
            </div>

            {showCreateAssignment && (
              <div className="mb-4 p-4 bg-white rounded-lg shadow">
                <form onSubmit={handleCreateAssignment} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g., Fraction Practice Week 1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Skill</label>
                    <select
                      value={newSkillId}
                      onChange={(e) => setNewSkillId(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    >
                      {skills.map((sk) => (
                        <option key={sk.id} value={sk.id}>{sk.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Number of Problems</label>
                    <input
                      type="number"
                      value={newProblemCount}
                      onChange={(e) => setNewProblemCount(Number(e.target.value))}
                      min={1}
                      max={20}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={creating}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                    >
                      {creating ? 'Creating...' : 'Create Assignment'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateAssignment(false)}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {classData.assignments.length === 0 ? (
              <p className="text-gray-500 bg-white p-4 rounded-lg shadow">No assignments yet.</p>
            ) : (
              <div className="space-y-3">
                {classData.assignments.map((a) => (
                  <div key={a.id} className="bg-white rounded-lg shadow">
                    <button
                      onClick={() => handleToggleAssignment(a.id)}
                      className="w-full p-4 text-left hover:bg-gray-50 flex justify-between items-center"
                    >
                      <div>
                        <h3 className="font-medium text-gray-900">{a.title}</h3>
                        <p className="text-sm text-gray-500">{a.skill_name}</p>
                        <p className="text-xs text-gray-400">{a.problem_count} problems</p>
                      </div>
                      <span className="text-gray-400">
                        {expandedAssignment === a.id ? '−' : '+'}
                      </span>
                    </button>
                    {expandedAssignment === a.id && (
                      <div className="border-t border-gray-200 p-4">
                        {loadingDetails ? (
                          <p className="text-gray-500 text-sm">Loading...</p>
                        ) : assignmentDetails ? (
                          <div className="space-y-3">
                            <p className="text-sm font-medium text-gray-700">Problem Results</p>
                            {assignmentDetails.problems.map((p, idx) => {
                              const pct = p.total_submissions > 0 
                                ? Math.round((p.correct_submissions / p.total_submissions) * 100) 
                                : 0;
                              return (
                                <div key={p.id} className="p-3 bg-gray-50 rounded-md">
                                  <div className="flex justify-between items-start mb-2">
                                    <span className="text-sm font-medium text-gray-800">
                                      {idx + 1}. {p.prompt}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-green-500"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <span className="text-xs text-gray-600 whitespace-nowrap">
                                      {p.correct_submissions}/{p.total_submissions} correct
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                            {assignmentDetails.problems.length === 0 && (
                              <p className="text-sm text-gray-500">No submissions yet.</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-gray-500 text-sm">Failed to load details.</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
