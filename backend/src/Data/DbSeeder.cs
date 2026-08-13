using AssignmentApp.API.Models;

namespace AssignmentApp.API.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (db.Users.Any()) return; // Already seeded

        // --- Users ---
        var admin = new User
        {
            Id = Guid.NewGuid(),
            Name = "Admin User",
            Email = "admin@school.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
            Role = UserRole.Admin
        };
        var teacher = new User
        {
            Id = Guid.NewGuid(),
            Name = "Jane Teacher",
            Email = "teacher@school.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Teacher@123"),
            Role = UserRole.Teacher
        };
        var student = new User
        {
            Id = Guid.NewGuid(),
            Name = "John Student",
            Email = "student@school.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Student@123"),
            Role = UserRole.Student
        };
        db.Users.AddRange(admin, teacher, student);

        // --- Class & Subject ---
        var cls = new Class { Id = Guid.NewGuid(), Name = "Class 10", Description = "Grade 10" };
        var subject = new Subject { Id = Guid.NewGuid(), ClassId = cls.Id, Name = "Mathematics" };
        db.Classes.Add(cls);
        db.Subjects.Add(subject);

        // --- Enrollments ---
        db.StudentClasses.Add(new StudentClass { StudentId = student.Id, ClassId = cls.Id });
        db.TeacherSubjects.Add(new TeacherSubject { TeacherId = teacher.Id, SubjectId = subject.Id });

        // --- Sample published assignment ---
        var assignment = new Assignment
        {
            Id = Guid.NewGuid(),
            SubjectId = subject.Id,
            TeacherId = teacher.Id,
            Title = "Algebra Basics",
            Description = "Solve the 10 problems in the attached sheet.",
            Deadline = DateTime.UtcNow.AddDays(7),
            MaxMarks = 100,
            Status = AssignmentStatus.Published
        };
        db.Assignments.Add(assignment);

        await db.SaveChangesAsync();
    }
}
