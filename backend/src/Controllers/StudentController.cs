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
[Authorize(Roles = "Student")]
public class StudentController : ControllerBase
{
    private readonly AppDbContext _db;

    public StudentController(AppDbContext db) => _db = db;

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // ── View assignments for student's class ──────────────────────────────────

    [HttpGet("assignments")]
    public async Task<IActionResult> GetMyAssignments()
    {
        // Get the class IDs this student is enrolled in
        var classIds = await _db.StudentClasses
            .Where(sc => sc.StudentId == CurrentUserId)
            .Select(sc => sc.ClassId)
            .ToListAsync();

        // Get published assignments for subjects in those classes
        var assignments = await _db.Assignments
            .Where(a => a.Status == AssignmentStatus.Published
                && classIds.Contains(a.Subject.ClassId))
            .Include(a => a.Subject).ThenInclude(s => s.Class)
            .Include(a => a.Teacher)
            .Select(a => new AssignmentDto(
                a.Id, a.Title, a.Description, a.Deadline, a.MaxMarks,
                a.Status.ToString(), a.Subject.Name, a.Subject.Class.Name,
                a.Teacher.Name, a.CreatedAt))
            .ToListAsync();

        return Ok(assignments);
    }

    [HttpGet("assignments/{id}")]
    public async Task<IActionResult> GetAssignment(Guid id)
    {
        var classIds = await _db.StudentClasses
            .Where(sc => sc.StudentId == CurrentUserId)
            .Select(sc => sc.ClassId)
            .ToListAsync();

        var assignment = await _db.Assignments
            .Where(a => a.Id == id
                && a.Status == AssignmentStatus.Published
                && classIds.Contains(a.Subject.ClassId))
            .Include(a => a.Subject).ThenInclude(s => s.Class)
            .Include(a => a.Teacher)
            .Select(a => new AssignmentDto(
                a.Id, a.Title, a.Description, a.Deadline, a.MaxMarks,
                a.Status.ToString(), a.Subject.Name, a.Subject.Class.Name,
                a.Teacher.Name, a.CreatedAt))
            .FirstOrDefaultAsync();

        if (assignment == null) return NotFound();
        return Ok(assignment);
    }

    // ── Submissions ───────────────────────────────────────────────────────────

    [HttpPost("assignments/{assignmentId}/submit")]
    public async Task<IActionResult> Submit(Guid assignmentId, [FromBody] CreateSubmissionRequest req)
    {
        var assignment = await _db.Assignments
            .Include(a => a.Subject)
            .FirstOrDefaultAsync(a => a.Id == assignmentId
                && a.Status == AssignmentStatus.Published);

        if (assignment == null) return NotFound();

        // Check student is enrolled in this class
        var isEnrolled = await _db.StudentClasses
            .AnyAsync(sc => sc.StudentId == CurrentUserId
                && sc.ClassId == assignment.Subject.ClassId);

        if (!isEnrolled) return Forbid();

        // Check deadline
        if (DateTime.UtcNow > assignment.Deadline)
            return BadRequest(new { message = "The deadline has passed." });

        // Check no duplicate submission
        var existing = await _db.Submissions
            .FirstOrDefaultAsync(s => s.AssignmentId == assignmentId
                && s.StudentId == CurrentUserId);

        if (existing != null)
            return Conflict(new { message = "You have already submitted. Use PUT to update." });

        var submission = new Submission
        {
            AssignmentId = assignmentId,
            StudentId = CurrentUserId,
            Answer = req.Answer,
            Status = SubmissionStatus.Submitted
        };

        _db.Submissions.Add(submission);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetMySubmissions), new { id = submission.Id });
    }

    [HttpPut("submissions/{submissionId}")]
    public async Task<IActionResult> UpdateSubmission(Guid submissionId, [FromBody] UpdateSubmissionRequest req)
    {
        var submission = await _db.Submissions
            .Include(s => s.Assignment)
            .FirstOrDefaultAsync(s => s.Id == submissionId
                && s.StudentId == CurrentUserId);

        if (submission == null) return NotFound();

        // Cannot update after deadline
        if (DateTime.UtcNow > submission.Assignment.Deadline)
            return BadRequest(new { message = "Cannot update after the deadline." });

        // Cannot update if already graded
        if (submission.Status == SubmissionStatus.Graded)
            return BadRequest(new { message = "Cannot update a graded submission." });

        submission.Answer = req.Answer;
        submission.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return NoContent();
    }

    [HttpGet("submissions")]
    public async Task<IActionResult> GetMySubmissions()
    {
        var submissions = await _db.Submissions
            .Where(s => s.StudentId == CurrentUserId)
            .Include(s => s.Assignment)
            .Select(s => new SubmissionDto(
                s.Id, s.AssignmentId, s.Assignment.Title,
                "Me", s.Answer, s.Marks, s.Feedback,
                s.Status.ToString(), s.SubmittedAt, s.UpdatedAt))
            .ToListAsync();

        return Ok(submissions);
    }

    [HttpDelete("submissions/{submissionId}")]
    public async Task<IActionResult> DeleteSubmission(Guid submissionId)
    {
        var submission = await _db.Submissions
            .Include(s => s.Assignment)
            .FirstOrDefaultAsync(s => s.Id == submissionId
                && s.StudentId == CurrentUserId);

        if (submission == null) return NotFound();

        if (submission.Status == SubmissionStatus.Graded)
            return BadRequest(new { message = "Cannot delete a graded submission." });

        if (DateTime.UtcNow > submission.Assignment.Deadline)
            return BadRequest(new { message = "Cannot delete after the deadline." });

        _db.Submissions.Remove(submission);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
