export interface User {
  id: number;
  name: string;
  email: string;
  role: 'teacher' | 'student';
}

export interface Classroom {
  id: number;
  name: string;
  join_code: string;
  teacher_id: number;
}

export interface Skill {
  id: number;
  name: string;
  description: string;
}

export interface Assignment {
  id: number;
  class_id: number;
  skill_id: number;
  title: string;
  created_at: string;
}

export interface Problem {
  id: number;
  assignment_id: number;
  prompt: string;
  correct_answer?: string;
}

export interface Submission {
  id: number;
  problem_id: number;
  student_id: number;
  answer: string;
  is_correct: boolean;
  created_at: string;
}

export interface StudentProgress {
  skill_id: number;
  skill_name: string;
  mastery: number;
}
