export type Role = 'Admin' | 'Teacher' | 'Student';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AuthState {
  token: string;
  name: string;
  role: Role;
}

export interface ClassDto {
  id: string;
  name: string;
  description: string;
}

export interface SubjectDto {
  id: string;
  name: string;
  classId: string;
  className: string;
}

export interface AssignmentDto {
  id: string;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  status: 'Draft' | 'Published';
  subjectName: string;
  className: string;
  teacherName: string;
  createdAt: string;
}

export interface SubmissionDto {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  studentName: string;
  answer: string;
  marks: number | null;
  feedback: string | null;
  status: 'Submitted' | 'Late' | 'Graded';
  submittedAt: string;
  updatedAt: string;
}

export interface CreateAssignmentForm {
  subjectId: string;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  status: 'Draft' | 'Published';
}
