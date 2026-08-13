"use client";

import { useEffect, useState } from "react";
import SidebarLayout from "@/components/layout/SidebarLayout";
import {
  getUsers,
  getClasses,
  adminGetAllAssignments,
  adminGetAllSubmissions,
  createClass,
  createUser,
  deleteUser,
  getSubjects,
  createSubject,
  assignTeacher,
  enrollStudent,
} from "@/lib/api";
import type {
  User,
  ClassDto,
  AssignmentDto,
  SubmissionDto,
  SubjectDto,
} from "@/types";

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [classes, setClasses] = useState<ClassDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionDto[]>([]);
  const [tab, setTab] = useState("users");
  const [msg, setMsg] = useState("");

  // Forms
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "Student",
  });
  const [newClass, setNewClass] = useState({ name: "", description: "" });
  const [newSubject, setNewSubject] = useState({ classId: "", name: "" });
  const [assignForm, setAssignForm] = useState({
    subjectId: "",
    teacherId: "",
  });
  const [enrollForm, setEnrollForm] = useState({ classId: "", studentId: "" });

  useEffect(() => {
    getUsers().then((r) => setUsers(r.data));
    getClasses().then((r) => setClasses(r.data));
    adminGetAllAssignments().then((r) => setAssignments(r.data));
    adminGetAllSubmissions().then((r) => setSubmissions(r.data));
  }, []);

  // Load subjects when classes load
  useEffect(() => {
    if (classes.length > 0) {
      Promise.all(
        classes.map((c) => getSubjects(c.id).then((r) => r.data)),
      ).then((results) => setSubjects(results.flat()));
    }
  }, [classes]);

  const teachers = users.filter((u) => u.role === "Teacher");
  const students = users.filter((u) => u.role === "Student");

  const handleCreateUser = async () => {
    try {
      await createUser(newUser);
      const r = await getUsers();
      setUsers(r.data);
      setMsg("User created successfully!");
      setNewUser({ name: "", email: "", password: "", role: "Student" });
    } catch {
      setMsg("Failed to create user. Check all fields.");
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm("Delete this user and all their data?")) return;
    await deleteUser(id);
    setUsers((u) => u.filter((x) => x.id !== id));
    setMsg("User deleted.");
  };

  const handleCreateClass = async () => {
    try {
      await createClass(newClass);
      const r = await getClasses();
      setClasses(r.data);
      setMsg("Class created!");
      setNewClass({ name: "", description: "" });
    } catch {
      setMsg("Failed to create class.");
    }
  };

  const handleCreateSubject = async () => {
    if (!newSubject.classId || !newSubject.name)
      return setMsg("Select a class and enter subject name.");
    try {
      await createSubject(newSubject.classId, { name: newSubject.name });
      const results = await Promise.all(
        classes.map((c) => getSubjects(c.id).then((r) => r.data)),
      );
      setSubjects(results.flat());
      setMsg("Subject created!");
      setNewSubject((s) => ({ ...s, name: "" }));
    } catch {
      setMsg("Failed to create subject.");
    }
  };

  const handleAssignTeacher = async () => {
    if (!assignForm.subjectId || !assignForm.teacherId)
      return setMsg("Select both a subject and a teacher.");
    try {
      await assignTeacher(assignForm.subjectId, assignForm.teacherId);
      setMsg("Teacher assigned to subject!");
      setAssignForm({ subjectId: "", teacherId: "" });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setMsg(message || "Failed to assign teacher.");
    }
  };

  const handleEnrollStudent = async () => {
    if (!enrollForm.classId || !enrollForm.studentId)
      return setMsg("Select both a class and a student.");
    try {
      await enrollStudent(enrollForm.classId, enrollForm.studentId);
      setMsg("Student enrolled in class!");
      setEnrollForm({ classId: "", studentId: "" });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setMsg(message || "Failed to enroll student.");
    }
  };

  const inputCls =
    "w-full bg-white/5 border border-white/10 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-400/50 focus:bg-white/10 transition-all";
  const btnCls =
    "bg-gradient-to-r from-purple-600 to-purple-500 text-white text-sm px-4 py-2 rounded-lg hover:opacity-90 transition-opacity font-medium shrink-0";
  const selectCls = inputCls + " bg-black/40";

  return (
    <SidebarLayout activeTab={tab} onTabChange={setTab} title="Admin Dashboard">
      {msg && (
        <div className="mb-4 bg-purple-500/20 border border-purple-400/20 text-purple-200 text-sm rounded-xl px-4 py-3 flex justify-between items-center">
          {msg}
          <button
            onClick={() => setMsg("")}
            className="text-white/40 hover:text-white ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Users ── */}
      {tab === "users" && (
        <div className="space-y-5">
          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">Create User</h2>
            <div className="grid grid-cols-2 gap-3">
              {(["name", "email", "password"] as const).map((f) => (
                <input
                  key={f}
                  placeholder={f.charAt(0).toUpperCase() + f.slice(1)}
                  type={f === "password" ? "password" : "text"}
                  value={newUser[f]}
                  onChange={(e) =>
                    setNewUser((u) => ({ ...u, [f]: e.target.value }))
                  }
                  className={inputCls}
                />
              ))}
              <select
                value={newUser.role}
                onChange={(e) =>
                  setNewUser((u) => ({ ...u, role: e.target.value }))
                }
                className={selectCls}
              >
                {["Admin", "Teacher", "Student"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <button onClick={handleCreateUser} className={btnCls + " mt-4"}>
              Create User
            </button>
          </div>

          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.08]">
                  {["Name", "Email", "Role", "Joined", "Actions"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-white/50 font-medium text-xs uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-4 py-3 text-white font-medium">
                      {u.name}
                    </td>
                    <td className="px-4 py-3 text-white/60">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="bg-purple-500/20 text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded-full text-xs">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white/40 text-xs">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        className="text-red-400 hover:text-red-300 text-xs transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Classes ── */}
      {tab === "classes" && (
        <div className="space-y-5">
          {/* Create class */}
          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">Create Class</h2>
            <div className="flex gap-3">
              <input
                placeholder="Class name e.g. Class 10"
                value={newClass.name}
                onChange={(e) =>
                  setNewClass((c) => ({ ...c, name: e.target.value }))
                }
                className={inputCls}
              />
              <input
                placeholder="Description"
                value={newClass.description}
                onChange={(e) =>
                  setNewClass((c) => ({ ...c, description: e.target.value }))
                }
                className={inputCls}
              />
              <button onClick={handleCreateClass} className={btnCls}>
                Create
              </button>
            </div>
          </div>

          {/* Create subject */}
          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">
              Add Subject to Class
            </h2>
            <div className="flex gap-3">
              <select
                value={newSubject.classId}
                onChange={(e) =>
                  setNewSubject((s) => ({ ...s, classId: e.target.value }))
                }
                className={selectCls}
              >
                <option value="">— Select Class —</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                placeholder="Subject name e.g. Mathematics"
                value={newSubject.name}
                onChange={(e) =>
                  setNewSubject((s) => ({ ...s, name: e.target.value }))
                }
                className={inputCls}
              />
              <button onClick={handleCreateSubject} className={btnCls}>
                Add
              </button>
            </div>
          </div>

          {/* Assign teacher to subject */}
          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">
              Assign Teacher to Subject
            </h2>
            <div className="flex gap-3">
              <select
                value={assignForm.subjectId}
                onChange={(e) =>
                  setAssignForm((f) => ({ ...f, subjectId: e.target.value }))
                }
                className={selectCls}
              >
                <option value="">— Select Subject —</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className})
                  </option>
                ))}
              </select>
              <select
                value={assignForm.teacherId}
                onChange={(e) =>
                  setAssignForm((f) => ({ ...f, teacherId: e.target.value }))
                }
                className={selectCls}
              >
                <option value="">— Select Teacher —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button onClick={handleAssignTeacher} className={btnCls}>
                Assign
              </button>
            </div>
          </div>

          {/* Enroll student in class */}
          <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4">
              Enroll Student in Class
            </h2>
            <div className="flex gap-3">
              <select
                value={enrollForm.classId}
                onChange={(e) =>
                  setEnrollForm((f) => ({ ...f, classId: e.target.value }))
                }
                className={selectCls}
              >
                <option value="">— Select Class —</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={enrollForm.studentId}
                onChange={(e) =>
                  setEnrollForm((f) => ({ ...f, studentId: e.target.value }))
                }
                className={selectCls}
              >
                <option value="">— Select Student —</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button onClick={handleEnrollStudent} className={btnCls}>
                Enroll
              </button>
            </div>
          </div>

          {/* Class list */}
          <div className="grid grid-cols-3 gap-4">
            {classes.map((c) => (
              <div
                key={c.id}
                className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl p-4"
              >
                <p className="font-semibold text-white">{c.name}</p>
                <p className="text-white/40 text-sm mt-1">{c.description}</p>
                <div className="mt-2 space-y-1">
                  {subjects
                    .filter((s) => s.classId === c.id)
                    .map((s) => (
                      <span
                        key={s.id}
                        className="inline-block text-xs bg-purple-500/20 text-purple-300
                                                 border border-purple-500/20 px-2 py-0.5 rounded-full mr-1"
                      >
                        {s.name}
                      </span>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Assignments ── */}
      {tab === "assignments" && (
        <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.08]">
                {[
                  "Title",
                  "Subject",
                  "Class",
                  "Teacher",
                  "Deadline",
                  "Status",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-white/50 font-medium text-xs uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {assignments.map((a) => (
                <tr
                  key={a.id}
                  className="hover:bg-white/[0.03] transition-colors"
                >
                  <td className="px-4 py-3 text-white font-medium">
                    {a.title}
                  </td>
                  <td className="px-4 py-3 text-white/60">{a.subjectName}</td>
                  <td className="px-4 py-3 text-white/60">{a.className}</td>
                  <td className="px-4 py-3 text-white/60">{a.teacherName}</td>
                  <td className="px-4 py-3 text-white/40 text-xs">
                    {new Date(a.deadline).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium border
                      ${
                        a.status === "Published"
                          ? "bg-green-500/20 text-green-300 border-green-500/20"
                          : "bg-yellow-500/20 text-yellow-300 border-yellow-500/20"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
              {assignments.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-white/30"
                  >
                    No assignments yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Submissions ── */}
      {tab === "submissions" && (
        <div className="bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.08]">
                {["Student", "Assignment", "Status", "Marks", "Submitted"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-white/50 font-medium text-xs uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {submissions.map((s) => (
                <tr
                  key={s.id}
                  className="hover:bg-white/[0.03] transition-colors"
                >
                  <td className="px-4 py-3 text-white font-medium">
                    {s.studentName}
                  </td>
                  <td className="px-4 py-3 text-white/60">
                    {s.assignmentTitle}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium border
                      ${
                        s.status === "Graded"
                          ? "bg-green-500/20 text-green-300 border-green-500/20"
                          : s.status === "Late"
                            ? "bg-red-500/20 text-red-300 border-red-500/20"
                            : "bg-blue-500/20 text-blue-300 border-blue-500/20"
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white/60">{s.marks ?? "—"}</td>
                  <td className="px-4 py-3 text-white/40 text-xs">
                    {new Date(s.submittedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-white/30"
                  >
                    No submissions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </SidebarLayout>
  );
}
