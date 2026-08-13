namespace AssignmentApp.API.Models;

public class Class
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    // Navigation
    public ICollection<Subject> Subjects { get; set; } = new List<Subject>();
    public ICollection<StudentClass> StudentClasses { get; set; } = new List<StudentClass>();
}

public class Subject
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ClassId { get; set; }
    public string Name { get; set; } = string.Empty;

    // Navigation
    public Class Class { get; set; } = null!;
    public ICollection<TeacherSubject> TeacherSubjects { get; set; } = new List<TeacherSubject>();
    public ICollection<Assignment> Assignments { get; set; } = new List<Assignment>();
}

// Join table: student ↔ class
public class StudentClass
{
    public Guid StudentId { get; set; }
    public Guid ClassId { get; set; }
    public User Student { get; set; } = null!;
    public Class Class { get; set; } = null!;
}

// Join table: teacher ↔ subject
public class TeacherSubject
{
    public Guid TeacherId { get; set; }
    public Guid SubjectId { get; set; }
    public User Teacher { get; set; } = null!;
    public Subject Subject { get; set; } = null!;
}
