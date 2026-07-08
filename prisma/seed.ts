import { PrismaClient, ResourceType, PaperStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Learnbot…");

  // ── Demo student ────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("password123", 10);
  const student = await prisma.user.upsert({
    where: { email: "ada@school.edu" },
    update: {},
    create: {
      email: "ada@school.edu",
      name: "Ada Lovelace",
      passwordHash,
      streak: 3,
      longestStreak: 7,
      lastLoginAt: new Date(),
    },
  });

  // ── Subjects ────────────────────────────────────────────────
  const subjectData = [
    { name: "Mathematics", slug: "mathematics", color: "#7c5cff" },
    { name: "Physics", slug: "physics", color: "#38e8b0" },
    { name: "Computer Science", slug: "computer-science", color: "#ffd23f" },
    { name: "Biology", slug: "biology", color: "#ff6b6b" },
  ];

  const subjects: Record<string, string> = {};
  for (const s of subjectData) {
    const subject = await prisma.subject.upsert({
      where: { slug: s.slug },
      update: {},
      create: s,
    });
    subjects[s.slug] = subject.id;
  }

  // ── Resources ───────────────────────────────────────────────
  const resources = [
    {
      title: "Calculus cheat sheet (derivatives + integrals)",
      description: "One-page reference covering the product, quotient and chain rules.",
      url: "https://example.school.edu/notes/calc-cheatsheet.pdf",
      type: ResourceType.PDF,
      subject: "mathematics",
    },
    {
      title: "Linear algebra done right — lecture notes",
      description: "Vector spaces, eigenvalues and the spectral theorem, explained simply.",
      url: "https://example.school.edu/notes/linalg",
      type: ResourceType.NOTES,
      subject: "mathematics",
    },
    {
      title: "Newtonian mechanics problem set with solutions",
      description: "40 worked problems ramping from kinematics to rotational dynamics.",
      url: "https://example.school.edu/physics/mechanics-ps",
      type: ResourceType.PDF,
      subject: "physics",
    },
    {
      title: "Big-O and data structures — visual walkthrough",
      description: "Animated intro to arrays, hash maps, trees and their complexities.",
      url: "https://example.school.edu/cs/bigo-video",
      type: ResourceType.VIDEO,
      subject: "computer-science",
    },
    {
      title: "Intro to SQL — practice dataset",
      description: "A messy student-records CSV to practice joins and aggregations on.",
      url: "https://example.school.edu/cs/sql-dataset.csv",
      type: ResourceType.DATASET,
      subject: "computer-science",
    },
    {
      title: "Cell biology flashcard deck",
      description: "Organelles, the cell cycle and mitosis vs meiosis.",
      url: "https://example.school.edu/bio/cell-deck",
      type: ResourceType.LINK,
      subject: "biology",
    },
  ];

  for (const r of resources) {
    const existing = await prisma.resource.findFirst({ where: { title: r.title } });
    if (!existing) {
      await prisma.resource.create({
        data: {
          title: r.title,
          description: r.description,
          url: r.url,
          type: r.type,
          subjectId: subjects[r.subject],
        },
      });
    }
  }

  // Give a couple of resources starting votes from the demo student.
  const firstResource = await prisma.resource.findFirst({
    where: { title: { contains: "Calculus" } },
  });
  if (firstResource) {
    await prisma.vote.upsert({
      where: { userId_resourceId: { userId: student.id, resourceId: firstResource.id } },
      update: { value: 1 },
      create: { value: 1, userId: student.id, resourceId: firstResource.id },
    });
  }

  // ── Past papers for the demo student ────────────────────────
  const papers = [
    { subject: "Mathematics", year: 2023, title: "Paper 1 — Pure", status: PaperStatus.COMPLETED, timeSpent: 5400 },
    { subject: "Mathematics", year: 2022, title: "Paper 2 — Statistics", status: PaperStatus.IN_PROGRESS, timeSpent: 1800 },
    { subject: "Physics", year: 2023, title: "Paper 1 — Mechanics", status: PaperStatus.NOT_STARTED, timeSpent: 0 },
    { subject: "Computer Science", year: 2023, title: "Paper 1 — Theory", status: PaperStatus.NOT_STARTED, timeSpent: 0 },
  ];
  for (const p of papers) {
    const existing = await prisma.pastPaper.findFirst({
      where: { userId: student.id, subject: p.subject, year: p.year, title: p.title },
    });
    if (!existing) {
      await prisma.pastPaper.create({ data: { ...p, userId: student.id } });
    }
  }

  // ── Clubs ───────────────────────────────────────────────────
  const clubs = [
    {
      name: "Robotics Society",
      description: "Design, build and battle autonomous robots. Weekly build nights.",
      meetingInfo: "Wednesdays 5pm · Engineering Lab B",
      tags: ["engineering", "coding", "hardware", "competition", "stem"],
    },
    {
      name: "Debate Union",
      description: "Sharpen your arguments in parliamentary and policy debate formats.",
      meetingInfo: "Mondays 6pm · Room 204",
      tags: ["public-speaking", "politics", "writing", "competition", "humanities"],
    },
    {
      name: "Astronomy Club",
      description: "Telescope nights, astrophotography and cosmology reading group.",
      meetingInfo: "Fridays 8pm · Rooftop Observatory",
      tags: ["science", "physics", "photography", "outdoors", "stem"],
    },
    {
      name: "Coding Collective",
      description: "Hackathons, open-source contributions and interview prep.",
      meetingInfo: "Tuesdays 5pm · CS Lab",
      tags: ["coding", "stem", "competition", "career", "problem-solving"],
    },
    {
      name: "Creative Writing Circle",
      description: "Workshops for fiction, poetry and the school literary magazine.",
      meetingInfo: "Thursdays 4pm · Library Annex",
      tags: ["writing", "art", "humanities", "reading", "creative"],
    },
    {
      name: "Environmental Action",
      description: "Campus sustainability projects, tree planting and policy advocacy.",
      meetingInfo: "Wednesdays 4pm · Greenhouse",
      tags: ["outdoors", "science", "activism", "community", "leadership"],
    },
    {
      name: "Photography Guild",
      description: "Photo walks, darkroom sessions and monthly themed challenges.",
      meetingInfo: "Saturdays 11am · Art Studio 3",
      tags: ["photography", "art", "creative", "outdoors", "design"],
    },
  ];
  for (const c of clubs) {
    await prisma.club.upsert({ where: { name: c.name }, update: { tags: c.tags }, create: c });
  }

  console.log("Seed complete. Demo login: ada@school.edu / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
