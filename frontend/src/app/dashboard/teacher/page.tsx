'use client';

import { useEffect, useState } from 'react';
import SidebarLayout from '@/components/layout/SidebarLayout';
import {
  getMyAssignmentsTeacher, createAssignment, deleteAssignment,
  getSubmissionsForAssignment, gradeSubmission, deleteSubmissionTeacher,
  getMySubjects
} from '@/lib/api';
import type { AssignmentDto, SubmissionDto, SubjectDto } from '@/types';

export default function TeacherDashboard() {
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<string | null>(null);
  const [tab, setTab] = useState('assignments');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    subjectId: '', title: '', description: '',
    deadline: '', maxMarks: 100, status: 'Draft'
  });
  const [gradeForm, setGradeForm] = useState<{ [id: string]: { marks: string; feedback: string } }>({});

  useEffect(() => {
    getMyAssignmentsTeacher().then(r => setAssignments(r.data));
    getMySubjects().then(r => {
      setSubjects(r.data);
      if (r.data.length > 0) setForm(f => ({ ...f, subjectId: r.data[0].id }));
    });
  }, []);

  const loadSubmissions = async (assignmentId: string) => {
    setSelectedAssignment(assignmentId);
    const r = await getSubmissionsForAssignment(assignmentId);
    setSubmissions(r.data);
    setTab('submissions');
  };

  const handleCreate = async () => {
    try {
      await createAssignment({ ...form, maxMarks: Number(form.maxMarks) });
      const r = await getMyAssignmentsTeacher();
      setAssignments(r.data);
      setMsg('Assignment created!');
      setForm(f => ({ ...f, title: '', description: '', deadline: '', maxMarks: 100, status: 'Draft' }));
    } catch { setMsg('Failed. Make sure you are assigned to the subject.'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this assignment?')) return;
    await deleteAssignment(id);
    setAssignments(a => a.filter(x => x.id !== id));
  };

  const handleDeleteSubmission = async (submissionId: string) => {
    if (!confirm('Delete this submission?')) return;
    try {
      await deleteSubmissionTeacher(submissionId);
      if (selectedAssignment) await loadSubmissions(selectedAssignment);
      setMsg('Submission deleted.');
    } catch { setMsg('Failed to delete submission.'); }
  };

  const handleGrade = async (submissionId: string) => {
    const g = gradeForm[submissionId];
    if (!g?.marks) return setMsg('Please enter marks before grading.');
    try {
      await gradeSubmission(submissionId, { marks: Number(g.marks), feedback: g.feedback || '' });
      if (selectedAssignment) await loadSubmissions(selectedAssignment);
      setMsg('Graded successfully!');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setMsg(message || 'Grading failed. Check the marks value.');
    }
  };

  const inputCls = "w-full bg-white/5 border border-white/10 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-400/50 transition-all";
  const btnPrimary = "bg-gradient-to-r from-purple-600 to-purple-500 text-white text-sm px-5 py-2 rounded-lg hover:opacity-90 transition-opacity font-medium";

  return (
    <SidebarLayout activeTab={tab} onTabChange={setTab} title="Teacher Dashboard">
      {msg && (
        <div className="mb-4 bg-purple-500/20 border border-purple-400/20 text-purple-200 text-sm rounded-xl px-4 py-3">
          {msg}
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-5">
          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">Create Assignment</h2>

            {subjects.length === 0 ? (
              <p className="text-yellow-400/70 text-sm bg-yellow-500/10 border border-yellow-500/20
                            rounded-xl px-4 py-3">
                You are not assigned to any subjects yet. Ask the Admin to assign you first.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {/* Subject dropdown */}
                  <div className="col-span-2">
                    <label className="block text-white/50 text-xs mb-1 uppercase tracking-wider">Subject</label>
                    <select value={form.subjectId}
                      onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))}
                      className={inputCls + " bg-black/40"}>
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.className}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-white/50 text-xs mb-1 uppercase tracking-wider">Title</label>
                    <input placeholder="Assignment title" value={form.title}
                      onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      className={inputCls} />
                  </div>

                  <div>
                    <label className="block text-white/50 text-xs mb-1 uppercase tracking-wider">Max Marks</label>
                    <input placeholder="100" type="number" value={form.maxMarks}
                      onChange={e => setForm(f => ({ ...f, maxMarks: Number(e.target.value) }))}
                      className={inputCls} />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-white/50 text-xs mb-1 uppercase tracking-wider">Description</label>
                    <textarea placeholder="Describe the assignment..." value={form.description}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      className={inputCls} rows={3} />
                  </div>

                  <div>
                    <label className="block text-white/50 text-xs mb-1 uppercase tracking-wider">Deadline</label>
                    <input type="datetime-local" value={form.deadline}
                      onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                      className={inputCls + " bg-black/40"} />
                  </div>

                  <div>
                    <label className="block text-white/50 text-xs mb-1 uppercase tracking-wider">Status</label>
                    <select value={form.status}
                      onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                      className={inputCls + " bg-black/40"}>
                      <option>Draft</option>
                      <option>Published</option>
                    </select>
                  </div>
                </div>
                <button onClick={handleCreate} className={btnPrimary + " mt-4"}>
                  Create Assignment
                </button>
              </>
            )}
          </div>

          <div className="space-y-3">
            {assignments.map(a => (
              <div key={a.id} className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08]
                                          rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{a.title}</p>
                  <p className="text-sm text-white/40 mt-0.5">
                    {a.subjectName} · {a.className} · Due {new Date(a.deadline).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium border
                    ${a.status === 'Published'
                      ? 'bg-green-500/20 text-green-300 border-green-500/20'
                      : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/20'}`}>
                    {a.status}
                  </span>
                  <button onClick={() => loadSubmissions(a.id)}
                    className="text-purple-400 text-sm hover:text-purple-300 transition-colors">
                    Submissions
                  </button>
                  <button onClick={() => handleDelete(a.id)}
                    className="text-red-400 text-sm hover:text-red-300 transition-colors">
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {assignments.length === 0 && (
              <p className="text-white/30 text-sm text-center py-12">No assignments yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'submissions' && (
        <div className="space-y-4">
          {submissions.length === 0 && (
            <p className="text-white/30 text-sm text-center py-12">No submissions yet.</p>
          )}
          {submissions.map(s => (
            <div key={s.id} className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-white">{s.studentName}</p>
                  <p className="text-xs text-white/40">Submitted {new Date(s.submittedAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium border
                    ${s.status === 'Graded' ? 'bg-green-500/20 text-green-300 border-green-500/20'
                      : s.status === 'Late' ? 'bg-red-500/20 text-red-300 border-red-500/20'
                      : 'bg-blue-500/20 text-blue-300 border-blue-500/20'}`}>
                    {s.status}
                  </span>
                  <button onClick={() => handleDeleteSubmission(s.id)}
                    className="text-red-400 hover:text-red-300 text-xs transition-colors">
                    Delete
                  </button>
                </div>
              </div>
              <p className="text-sm text-white/60 bg-white/[0.04] rounded-xl p-3 mb-3">{s.answer}</p>
              {s.status !== 'Graded' ? (
                <div className="flex gap-3">
                  <input type="number" placeholder="Marks"
                    value={gradeForm[s.id]?.marks ?? ''}
                    onChange={e => setGradeForm(g => ({ ...g, [s.id]: { ...g[s.id], marks: e.target.value } }))}
                    className="bg-white/5 border border-white/10 text-white placeholder:text-white/30
                               rounded-lg px-3 py-2 text-sm w-24 focus:outline-none focus:border-purple-400/50" />
                  <input placeholder="Feedback"
                    value={gradeForm[s.id]?.feedback ?? ''}
                    onChange={e => setGradeForm(g => ({ ...g, [s.id]: { ...g[s.id], feedback: e.target.value } }))}
                    className="flex-1 bg-white/5 border border-white/10 text-white placeholder:text-white/30
                               rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-400/50" />
                  <button onClick={() => handleGrade(s.id)}
                    className="bg-gradient-to-r from-green-600 to-green-500 text-white text-sm
                               px-4 py-2 rounded-lg hover:opacity-90 transition-opacity font-medium">
                    Grade
                  </button>
                </div>
              ) : (
                <p className="text-sm text-white/50">
                  Marks: <strong className="text-white">{s.marks}</strong> · Feedback: {s.feedback}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </SidebarLayout>
  );
}
