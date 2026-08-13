'use client';

import { useEffect, useState, useRef } from 'react';
import SidebarLayout from '@/components/layout/SidebarLayout';
import {
  getMyAssignmentsStudent, getMySubmissions,
  submitAnswer, updateSubmission, deleteSubmissionStudent
} from '@/lib/api';
import type { AssignmentDto, SubmissionDto } from '@/types';

export default function StudentDashboard() {
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionDto[]>([]);
  const [tab, setTab] = useState('assignments');
  const [answers, setAnswers] = useState<{ [id: string]: string }>({});
  const [files, setFiles] = useState<{ [id: string]: File | null }>({});
  const [msg, setMsg] = useState('');
  const fileRefs = useRef<{ [id: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    getMyAssignmentsStudent().then(r => setAssignments(r.data));
    getMySubmissions().then(r => setSubmissions(r.data));
  }, []);

  const alreadySubmitted = (id: string) => submissions.find(s => s.assignmentId === id);
  const isPastDeadline = (deadline: string) => new Date() > new Date(deadline);
  const getFileLabel = (id: string) => files[id]?.name ?? 'No file chosen';

  const handleSubmit = async (assignmentId: string) => {
    const answer = answers[assignmentId];
    const file = files[assignmentId];
    if (!answer?.trim() && !file) return setMsg('Please write an answer or attach a file.');
    try {
      const fileNote = file ? `\n\n[Attached file: ${file.name}]` : '';
      await submitAnswer(assignmentId, (answer || '') + fileNote);
      const r = await getMySubmissions();
      setSubmissions(r.data);
      setMsg('Submitted successfully!');
      setFiles(f => ({ ...f, [assignmentId]: null }));
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setMsg(message || 'Submission failed.');
    }
  };

  const handleDeleteSubmission = async (submissionId: string) => {
    if (!confirm('Delete this submission?')) return;
    try {
      await deleteSubmissionStudent(submissionId);
      const r = await getMySubmissions();
      setSubmissions(r.data);
      setMsg('Submission deleted.');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setMsg(message || 'Cannot delete this submission.');
    }
  };

  const handleUpdate = async (submissionId: string, assignmentId: string) => {    const answer = answers[assignmentId];
    const file = files[assignmentId];
    if (!answer?.trim() && !file) return;
    try {
      const fileNote = file ? `\n\n[Attached file: ${file.name}]` : '';
      await updateSubmission(submissionId, (answer || '') + fileNote);
      const r = await getMySubmissions();
      setSubmissions(r.data);
      setMsg('Updated successfully!');
    } catch { setMsg('Update failed.'); }
  };

  const inputCls = "w-full bg-white/5 border border-white/10 text-white placeholder:text-white/30 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-purple-400/50 transition-all";

  return (
    <SidebarLayout activeTab={tab} onTabChange={setTab} title="My Assignments">
      {msg && (
        <div className="mb-4 bg-purple-500/20 border border-purple-400/20 text-purple-200 text-sm rounded-xl px-4 py-3">
          {msg}
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-4">
          {assignments.map(a => {
            const existing = alreadySubmitted(a.id);
            const past = isPastDeadline(a.deadline);
            return (
              <div key={a.id} className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-white">{a.title}</p>
                    <p className="text-sm text-white/40">{a.subjectName} · {a.className} · by {a.teacherName}</p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className={`text-sm font-medium ${past ? 'text-red-400' : 'text-green-400'}`}>
                      {past ? 'Deadline passed' : `Due ${new Date(a.deadline).toLocaleDateString()}`}
                    </p>
                    <p className="text-xs text-white/30">Max: {a.maxMarks} marks</p>
                  </div>
                </div>
                <p className="text-sm text-white/50 mb-4">{a.description}</p>

                {existing ? (
                  <div>
                    <div className="bg-white/[0.04] rounded-xl p-3 text-sm text-white/60 mb-3">
                      <strong className="text-white/80">Your answer:</strong> {existing.answer}
                    </div>
                    {!past && existing.status !== 'Graded' && (
                      <div className="space-y-2">
                        <textarea placeholder="Update your answer…" value={answers[a.id] ?? ''}
                          onChange={e => setAnswers(ans => ({ ...ans, [a.id]: e.target.value }))}
                          className={inputCls} rows={2} />
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-2 cursor-pointer bg-white/5 hover:bg-white/10
                                            text-white/60 hover:text-white text-sm px-3 py-2 rounded-lg
                                            border border-white/10 transition-colors">
                            📎 Attach File
                            <input type="file" className="hidden" accept=".pdf,.doc,.docx"
                              ref={el => { fileRefs.current[a.id] = el; }}
                              onChange={e => setFiles(f => ({ ...f, [a.id]: e.target.files?.[0] ?? null }))} />
                          </label>
                          <span className="text-xs text-white/30 truncate max-w-xs">{getFileLabel(a.id)}</span>
                          <button onClick={() => handleUpdate(existing.id, a.id)}
                            className="ml-auto bg-gradient-to-r from-yellow-600 to-yellow-500 text-white
                                       text-sm px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">
                            Update
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  !past && (
                    <div className="space-y-2">
                      <textarea placeholder="Write your answer here…" value={answers[a.id] ?? ''}
                        onChange={e => setAnswers(ans => ({ ...ans, [a.id]: e.target.value }))}
                        className={inputCls} rows={3} />
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 cursor-pointer bg-white/5 hover:bg-white/10
                                          text-white/60 hover:text-white text-sm px-3 py-2 rounded-lg
                                          border border-white/10 transition-colors">
                          📎 Attach PDF / Word
                          <input type="file" className="hidden" accept=".pdf,.doc,.docx"
                            ref={el => { fileRefs.current[a.id] = el; }}
                            onChange={e => setFiles(f => ({ ...f, [a.id]: e.target.files?.[0] ?? null }))} />
                        </label>
                        <span className="text-xs text-white/30 truncate max-w-xs">{getFileLabel(a.id)}</span>
                        <button onClick={() => handleSubmit(a.id)}
                          className="ml-auto bg-gradient-to-r from-purple-600 to-purple-500 text-white
                                     text-sm px-5 py-2 rounded-lg hover:opacity-90 transition-opacity">
                          Submit
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            );
          })}
          {assignments.length === 0 && (
            <p className="text-white/30 text-sm text-center py-12">No assignments available yet.</p>
          )}
        </div>
      )}

      {tab === 'submissions' && (
        <div className="space-y-4">
          {submissions.map(s => (
            <div key={s.id} className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-white">{s.assignmentTitle}</p>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium border
                    ${s.status === 'Graded' ? 'bg-green-500/20 text-green-300 border-green-500/20'
                      : s.status === 'Late' ? 'bg-red-500/20 text-red-300 border-red-500/20'
                      : 'bg-blue-500/20 text-blue-300 border-blue-500/20'}`}>
                    {s.status}
                  </span>
                  {s.status !== 'Graded' && (
                    <button onClick={() => handleDeleteSubmission(s.id)}
                      className="text-red-400 hover:text-red-300 text-xs transition-colors">
                      Delete
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-white/50 mb-2">{s.answer}</p>
              {s.status === 'Graded' && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-sm">
                  <p className="text-green-300">Marks: <strong>{s.marks}</strong></p>
                  <p className="text-white/50 mt-0.5">Feedback: {s.feedback}</p>
                </div>
              )}
              <p className="text-xs text-white/30 mt-2">Submitted {new Date(s.submittedAt).toLocaleString()}</p>
            </div>
          ))}
          {submissions.length === 0 && (
            <p className="text-white/30 text-sm text-center py-12">You haven&apos;t submitted anything yet.</p>
          )}
        </div>
      )}
    </SidebarLayout>
  );
}
