using System.Security.Claims;
using AssignmentApp.API.Data;
using AssignmentApp.API.DTOs;
using AssignmentApp.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssignmentApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Teacher")]
public class TeacherController : ControllerBase
{
    private readonly AppDbContext _db;

    public TeacherController(AppDbContext db) => _db = db;

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // ── Subjects ──────────────────────────────────────────────────────────────

    [HttpGet("subjects")]
    public async Task<IActionResult> GetMySubjects()
    {
        var subjects = await _db.TeacherSubjects
            .Where(ts => ts.TeacherId == CurrentUserId)
            .Include(ts => ts.Subject)
            .ThenInclude(s => s.Class)
            .Select(ts => new SubjectDto(
                ts.Subject.Id,
                ts.Subject.Name,
                ts.Subject.ClassId,
                ts.Subject.Class.Name))
            .ToListAsync();

        return Ok(subjects);
    }

    // ── Assignments ───────────────────────────────────────────────────────────

    [HttpGet("assignments")]
    public async Task<IActionResult> GetMyAssignments()
    {
        var assignments = await _db.Assignments
            .Where(a => a.TeacherId == CurrentUserId)
            .Include(a => a.Subject).ThenInclude(s => s.Class)
            .Include(a => a.Teacher)
            .Select(a => new AssignmentDto(
                a.Id, a.Title, a.Description, a.Deadline, a.MaxMarks,
                a.Status.ToString(), a.Subject.Name, a.Subject.Class.Name,
                a.Teacher.Name, a.CreatedAt))
            .ToListAsync();

        return Ok(assignments);
    }

    [HttpPost("assignments")]
    public async Task<IActionResult> CreateAssignment([FromBody] CreateAssignmentRequest req)
    {
        // Verify teacher is assigned to this subject
        var isAssigned = await _db.TeacherSubjects
            .AnyAsync(ts => ts.TeacherId == CurrentUserId && ts.SubjectId == req.SubjectId);

        if (!isAssigned)
            return Forbid();

        if (!Enum.TryParse<AssignmentStatus>(req.Status, out var status))
            return BadRequest(new { message = "Invalid status. Use 'Draft' or 'Published'." });

        var assignment = new Assignment
        {
            SubjectId = req.SubjectId,
            TeacherId = CurrentUserId,
            Title = req.Title,
            Description = req.Description,
            Deadline = req.Deadline.ToUniversalTime(),
            MaxMarks = req.MaxMarks,
            Status = status
        };

        _db.Assignments.Add(assignment);
        await _db.SaveChangesAsync();

        var subject = await _db.Subjects.Include(s => s.Class)
            .FirstAsync(s => s.Id == assignment.SubjectId);

        return CreatedAtAction(nameof(GetMyAssignments), new AssignmentDto(
            assignment.Id, assignment.Title, assignment.Description,
            assignment.Deadline, assignment.MaxMarks, assignment.Status.ToString(),
            subject.Name, subject.Class.Name, User.FindFirstValue(ClaimTypes.Name)!,
            assignment.CreatedAt));
    }

    [HttpPut("assignments/{id}")]
    public async Task<IActionResult> UpdateAssignment(Guid id, [FromBody] UpdateAssignmentRequest req)
    {
        var assignment = await _db.Assignments
            .FirstOrDefaultAsync(a => a.Id == id && a.TeacherId == CurrentUserId);

        if (assignment == null) return NotFound();

        if (req.Title != null) assignment.Title = req.Title;
        if (req.Description != null) assignment.Description = req.Description;
        if (req.Deadline.HasValue) assignment.Deadline = req.Deadline.Value.ToUniversalTime();
        if (req.MaxMarks.HasValue) assignment.MaxMarks = req.MaxMarks.Value;
        if (req.Status != null)
        {
            if (!Enum.TryParse<AssignmentStatus>(req.Status, out var status))
                return BadRequest(new { message = "Invalid status." });
            assignment.Status = status;
        }

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("assignments/{id}")]
    public async Task<IActionResult> DeleteAssignment(Guid id)
    {
        var assignment = await _db.Assignments
            .FirstOrDefaultAsync(a => a.Id == id && a.TeacherId == CurrentUserId);

        if (assignment == null) return NotFound();

        _db.Assignments.Remove(assignment);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Submissions ───────────────────────────────────────────────────────────

    [HttpGet("assignments/{assignmentId}/submissions")]
    public async Task<IActionResult> GetSubmissions(Guid assignmentId)
    {
        // Verify this assignment belongs to the teacher
        var assignmentExists = await _db.Assignments
            .AnyAsync(a => a.Id == assignmentId && a.TeacherId == CurrentUserId);

        if (!assignmentExists) return NotFound();

        var submissions = await _db.Submissions
            .Where(s => s.AssignmentId == assignmentId)
            .Include(s => s.Student)
            .Include(s => s.Assignment)
            .Select(s => new SubmissionDto(
                s.Id, s.AssignmentId, s.Assignment.Title,
                s.Student.Name, s.Answer, s.Marks, s.Feedback,
                s.Status.ToString(), s.SubmittedAt, s.UpdatedAt))
            .ToListAsync();

        return Ok(submissions);
    }

    [HttpPut("submissions/{submissionId}/grade")]
    public async Task<IActionResult> GradeSubmission(Guid submissionId, [FromBody] GradeSubmissionRequest req)
    {
        var submission = await _db.Submissions
            .Include(s => s.Assignment)
            .FirstOrDefaultAsync(s => s.Id == submissionId
                && s.Assignment.TeacherId == CurrentUserId);

        if (submission == null) return NotFound();

        if (req.Marks < 0 || req.Marks > submission.Assignment.MaxMarks)
            return BadRequest(new { message = $"Marks must be between 0 and {submission.Assignment.MaxMarks}." });

        submission.Marks = req.Marks;
        submission.Feedback = req.Feedback;
        submission.Status = SubmissionStatus.Graded;
        submission.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("submissions/{submissionId}")]
    public async Task<IActionResult> DeleteSubmission(Guid submissionId)
    {
        var submission = await _db.Submissions
            .Include(s => s.Assignment)
            .FirstOrDefaultAsync(s => s.Id == submissionId
                && s.Assignment.TeacherId == CurrentUserId);

        if (submission == null) return NotFound();

        _db.Submissions.Remove(submission);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
