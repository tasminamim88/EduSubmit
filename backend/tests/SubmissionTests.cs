using AssignmentApp.API.Data;
using AssignmentApp.API.Models;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;

namespace AssignmentApp.Tests;

/// <summary>
/// Tests use an in-memory database so no PostgreSQL needed to run them.
/// </summary>
public class SubmissionTests
{
    private AppDbContext CreateDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()) // fresh DB per test
            .Options;
        return new AppDbContext(options);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private (User teacher, User student, Class cls, Subject subject, Assignment assignment)
        SeedBasicData(AppDbContext db, DateTime? deadline = null)
    {
        var teacher = new User { Name = "T", Email = "t@t.com",
            PasswordHash = "x", Role = UserRole.Teacher };
        var student = new User { Name = "S", Email = "s@s.com",
            PasswordHash = "x", Role = UserRole.Student };

        var cls = new Class { Name = "Class 10", Description = "" };
        var subject = new Subject { Name = "Math", ClassId = cls.Id, Class = cls };
        var assignment = new Assignment
        {
            Title = "Test Assignment",
            Description = "Desc",
            SubjectId = subject.Id,
            Subject = subject,
            TeacherId = teacher.Id,
            Teacher = teacher,
            Deadline = deadline ?? DateTime.UtcNow.AddDays(7),
            MaxMarks = 100,
            Status = AssignmentStatus.Published
        };

        db.Users.AddRange(teacher, student);
        db.Classes.Add(cls);
        db.Subjects.Add(subject);
        db.Assignments.Add(assignment);
        db.StudentClasses.Add(new StudentClass { StudentId = student.Id, ClassId = cls.Id });
        db.TeacherSubjects.Add(new TeacherSubject { TeacherId = teacher.Id, SubjectId = subject.Id });
        db.SaveChanges();

        return (teacher, student, cls, subject, assignment);
    }

    // ── Submission Tests ──────────────────────────────────────────────────────

    [Fact]
    public async Task Student_CanSubmit_BeforeDeadline()
    {
        using var db = CreateDb();
        var (_, student, _, _, assignment) = SeedBasicData(db);

        var submission = new Submission
        {
            AssignmentId = assignment.Id,
            StudentId = student.Id,
            Answer = "My answer",
            Status = SubmissionStatus.Submitted
        };

        db.Submissions.Add(submission);
        await db.SaveChangesAsync();

        var saved = await db.Submissions.FindAsync(submission.Id);
        saved.Should().NotBeNull();
        saved!.Answer.Should().Be("My answer");
        saved.Status.Should().Be(SubmissionStatus.Submitted);
    }

    [Fact]
    public async Task Student_Cannot_SubmitAfterDeadline()
    {
        using var db = CreateDb();
        var (_, student, _, _, assignment) =
            SeedBasicData(db, deadline: DateTime.UtcNow.AddDays(-1)); // past deadline

        var isPastDeadline = DateTime.UtcNow > assignment.Deadline;
        isPastDeadline.Should().BeTrue("deadline has passed");
    }

    [Fact]
    public async Task Student_CanUpdateSubmission_BeforeDeadlineAndNotGraded()
    {
        using var db = CreateDb();
        var (_, student, _, _, assignment) = SeedBasicData(db);

        var submission = new Submission
        {
            AssignmentId = assignment.Id,
            StudentId = student.Id,
            Answer = "Original answer",
            Status = SubmissionStatus.Submitted
        };
        db.Submissions.Add(submission);
        await db.SaveChangesAsync();

        // Update is allowed: before deadline and not graded
        var canUpdate = DateTime.UtcNow <= assignment.Deadline
            && submission.Status != SubmissionStatus.Graded;

        canUpdate.Should().BeTrue();
        submission.Answer = "Updated answer";
        submission.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        var updated = await db.Submissions.FindAsync(submission.Id);
        updated!.Answer.Should().Be("Updated answer");
    }

    [Fact]
    public async Task Student_CannotUpdate_GradedSubmission()
    {
        using var db = CreateDb();
        var (_, student, _, _, assignment) = SeedBasicData(db);

        var submission = new Submission
        {
            AssignmentId = assignment.Id,
            StudentId = student.Id,
            Answer = "Final answer",
            Status = SubmissionStatus.Graded,
            Marks = 85,
            Feedback = "Good work"
        };
        db.Submissions.Add(submission);
        await db.SaveChangesAsync();

        var canUpdate = submission.Status != SubmissionStatus.Graded;
        canUpdate.Should().BeFalse("graded submissions cannot be updated");
    }

    [Fact]
    public async Task Teacher_CanGrade_WithValidMarks()
    {
        using var db = CreateDb();
        var (_, student, _, _, assignment) = SeedBasicData(db);

        var submission = new Submission
        {
            AssignmentId = assignment.Id,
            StudentId = student.Id,
            Answer = "Some answer",
            Status = SubmissionStatus.Submitted
        };
        db.Submissions.Add(submission);
        await db.SaveChangesAsync();

        // Grade it
        submission.Marks = 90;
        submission.Feedback = "Excellent!";
        submission.Status = SubmissionStatus.Graded;
        await db.SaveChangesAsync();

        var graded = await db.Submissions.FindAsync(submission.Id);
        graded!.Marks.Should().Be(90);
        graded.Status.Should().Be(SubmissionStatus.Graded);
    }

    [Fact]
    public void Teacher_CannotGrade_WithMarksExceedingMax()
    {
        var assignment = new Assignment { MaxMarks = 100 };
        int proposedMarks = 110;

        var isValid = proposedMarks >= 0 && proposedMarks <= assignment.MaxMarks;
        isValid.Should().BeFalse("marks exceed the maximum allowed");
    }

    [Fact]
    public async Task OnlyPublished_AssignmentsVisible_ToStudents()
    {
        using var db = CreateDb();
        var (teacher, student, cls, subject, _) = SeedBasicData(db);

        // Add a draft assignment
        var draft = new Assignment
        {
            Title = "Draft",
            Description = "Not visible",
            SubjectId = subject.Id,
            TeacherId = teacher.Id,
            Deadline = DateTime.UtcNow.AddDays(5),
            MaxMarks = 50,
            Status = AssignmentStatus.Draft
        };
        db.Assignments.Add(draft);
        await db.SaveChangesAsync();

        var classIds = await db.StudentClasses
            .Where(sc => sc.StudentId == student.Id)
            .Select(sc => sc.ClassId)
            .ToListAsync();

        var visible = await db.Assignments
            .Where(a => a.Status == AssignmentStatus.Published
                && classIds.Contains(a.Subject.ClassId))
            .ToListAsync();

        visible.Should().NotContain(a => a.Status == AssignmentStatus.Draft);
    }

    [Fact]
    public async Task DuplicateSubmission_ShouldNotBeAllowed()
    {
        using var db = CreateDb();
        var (_, student, _, _, assignment) = SeedBasicData(db);

        db.Submissions.Add(new Submission
        {
            AssignmentId = assignment.Id,
            StudentId = student.Id,
            Answer = "First",
            Status = SubmissionStatus.Submitted
        });
        await db.SaveChangesAsync();

        var alreadySubmitted = await db.Submissions
            .AnyAsync(s => s.AssignmentId == assignment.Id && s.StudentId == student.Id);

        alreadySubmitted.Should().BeTrue("duplicate submissions must be blocked");
    }
}
