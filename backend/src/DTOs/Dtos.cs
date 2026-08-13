using AssignmentApp.API.Models;

namespace AssignmentApp.API.DTOs;

// ── Auth ──────────────────────────────────────────────────────────────────────
public record LoginRequest(string Email, string Password);

public record LoginResponse(string Token, string Name, string Role);

public record RegisterRequest(string Name, string Email, string Password, string Role);

// ── Users (Admin) ─────────────────────────────────────────────────────────────
public record UserDto(Guid Id, string Name, string Email, string Role, DateTime CreatedAt);

// ── Classes / Subjects ────────────────────────────────────────────────────────
public record CreateClassRequest(string Name, string Description);
public record ClassDto(Guid Id, string Name, string Description);

public record CreateSubjectRequest(string Name);
public record SubjectDto(Guid Id, string Name, Guid ClassId, string ClassName);

public record AssignTeacherRequest(Guid TeacherId);
public record EnrollStudentRequest(Guid StudentId);

// ── Assignments ───────────────────────────────────────────────────────────────
public record CreateAssignmentRequest(
    Guid SubjectId,
    string Title,
    string Description,
    DateTime Deadline,
    int MaxMarks,
    string Status   // "Draft" or "Published"
);

public record UpdateAssignmentRequest(
    string? Title,
    string? Description,
    DateTime? Deadline,
    int? MaxMarks,
    string? Status
);

public record AssignmentDto(
    Guid Id,
    string Title,
    string Description,
    DateTime Deadline,
    int MaxMarks,
    string Status,
    string SubjectName,
    string ClassName,
    string TeacherName,
    DateTime CreatedAt
);

// ── Submissions ───────────────────────────────────────────────────────────────
public record CreateSubmissionRequest(string Answer);

public record UpdateSubmissionRequest(string Answer);

public record GradeSubmissionRequest(int Marks, string Feedback);

public record SubmissionDto(
    Guid Id,
    Guid AssignmentId,
    string AssignmentTitle,
    string StudentName,
    string Answer,
    int? Marks,
    string? Feedback,
    string Status,
    DateTime SubmittedAt,
    DateTime UpdatedAt
);
