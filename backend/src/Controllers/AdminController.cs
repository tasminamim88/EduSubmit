using AssignmentApp.API.Data;
using AssignmentApp.API.DTOs;
using AssignmentApp.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssignmentApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminController(AppDbContext db) => _db = db;

    // ── Users ─────────────────────────────────────────────────────────────────

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers([FromQuery] string? role)
    {
        var query = _db.Users.AsQueryable();
        if (!string.IsNullOrEmpty(role))
            query = query.Where(u => u.Role.ToString() == role);

        var users = await query
            .Select(u => new UserDto(u.Id, u.Name, u.Email, u.Role.ToString(), u.CreatedAt))
            .ToListAsync();

        return Ok(users);
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(Guid id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();
        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Classes ───────────────────────────────────────────────────────────────

    [HttpGet("classes")]
    public async Task<IActionResult> GetClasses()
    {
        var classes = await _db.Classes
            .Select(c => new ClassDto(c.Id, c.Name, c.Description))
            .ToListAsync();
        return Ok(classes);
    }

    [HttpPost("classes")]
    public async Task<IActionResult> CreateClass([FromBody] CreateClassRequest req)
    {
        var cls = new Class { Name = req.Name, Description = req.Description };
        _db.Classes.Add(cls);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetClasses), new ClassDto(cls.Id, cls.Name, cls.Description));
    }

    [HttpDelete("classes/{id}")]
    public async Task<IActionResult> DeleteClass(Guid id)
    {
        var cls = await _db.Classes.FindAsync(id);
        if (cls == null) return NotFound();
        _db.Classes.Remove(cls);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ── Subjects ──────────────────────────────────────────────────────────────

    [HttpGet("classes/{classId}/subjects")]
    public async Task<IActionResult> GetSubjects(Guid classId)
    {
        var subjects = await _db.Subjects
            .Where(s => s.ClassId == classId)
            .Include(s => s.Class)
            .Select(s => new SubjectDto(s.Id, s.Name, s.ClassId, s.Class.Name))
            .ToListAsync();
        return Ok(subjects);
    }

    [HttpPost("classes/{classId}/subjects")]
    public async Task<IActionResult> CreateSubject(Guid classId, [FromBody] CreateSubjectRequest req)
    {
        if (!await _db.Classes.AnyAsync(c => c.Id == classId))
            return NotFound(new { message = "Class not found." });

        var subject = new Subject { ClassId = classId, Name = req.Name };
        _db.Subjects.Add(subject);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetSubjects),
            new SubjectDto(subject.Id, subject.Name, subject.ClassId, ""));
    }

    // ── Assign teacher to subject ─────────────────────────────────────────────

    [HttpPost("subjects/{subjectId}/teachers")]
    public async Task<IActionResult> AssignTeacher(Guid subjectId, [FromBody] AssignTeacherRequest req)
    {
        if (!await _db.Subjects.AnyAsync(s => s.Id == subjectId))
            return NotFound(new { message = "Subject not found." });

        var teacher = await _db.Users.FindAsync(req.TeacherId);
        if (teacher == null || teacher.Role != UserRole.Teacher)
            return BadRequest(new { message = "User is not a teacher." });

        var exists = await _db.TeacherSubjects
            .AnyAsync(ts => ts.TeacherId == req.TeacherId && ts.SubjectId == subjectId);
        if (exists) return Conflict(new { message = "Already assigned." });

        _db.TeacherSubjects.Add(new TeacherSubject
        {
            TeacherId = req.TeacherId,
            SubjectId = subjectId
        });
        await _db.SaveChangesAsync();
        return Ok(new { message = "Teacher assigned." });
    }

    // ── Enroll student in class ───────────────────────────────────────────────

    [HttpPost("classes/{classId}/students")]
    public async Task<IActionResult> EnrollStudent(Guid classId, [FromBody] EnrollStudentRequest req)
    {
        if (!await _db.Classes.AnyAsync(c => c.Id == classId))
            return NotFound(new { message = "Class not found." });

        var student = await _db.Users.FindAsync(req.StudentId);
        if (student == null || student.Role != UserRole.Student)
            return BadRequest(new { message = "User is not a student." });

        var exists = await _db.StudentClasses
            .AnyAsync(sc => sc.StudentId == req.StudentId && sc.ClassId == classId);
        if (exists) return Conflict(new { message = "Already enrolled." });

        _db.StudentClasses.Add(new StudentClass
        {
            StudentId = req.StudentId,
            ClassId = classId
        });
        await _db.SaveChangesAsync();
        return Ok(new { message = "Student enrolled." });
    }

    // ── View all assignments & submissions ────────────────────────────────────

    [HttpGet("assignments")]
    public async Task<IActionResult> GetAllAssignments()
    {
        var assignments = await _db.Assignments
            .Include(a => a.Subject).ThenInclude(s => s.Class)
            .Include(a => a.Teacher)
            .Select(a => new AssignmentDto(
                a.Id, a.Title, a.Description, a.Deadline, a.MaxMarks,
                a.Status.ToString(), a.Subject.Name, a.Subject.Class.Name,
                a.Teacher.Name, a.CreatedAt))
            .ToListAsync();
        return Ok(assignments);
    }

    [HttpGet("submissions")]
    public async Task<IActionResult> GetAllSubmissions()
    {
        var submissions = await _db.Submissions
            .Include(s => s.Assignment)
            .Include(s => s.Student)
            .Select(s => new SubmissionDto(
                s.Id, s.AssignmentId, s.Assignment.Title,
                s.Student.Name, s.Answer, s.Marks, s.Feedback,
                s.Status.ToString(), s.SubmittedAt, s.UpdatedAt))
            .ToListAsync();
        return Ok(submissions);
    }
}
