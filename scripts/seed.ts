/**
 * Development Seed Script (Fictional Data Only)
 * Usage: npm run seed
 * Refuses to run when NODE_ENV === "production".
 */
import bcrypt from "bcryptjs";
import { subDays, addDays } from "date-fns";
import { connectDB } from "../src/lib/db/connect";
import { User } from "../src/models/User";
import { Application } from "../src/models/Application";
import { Activity } from "../src/models/Activity";
import { FollowUp } from "../src/models/FollowUp";
import { Interview } from "../src/models/Interview";
import { Contact } from "../src/models/Contact";
import { DocumentItem } from "../src/models/Document";
import { InterviewQuestion } from "../src/models/InterviewQuestion";

async function seed() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run seed script in production.");
    process.exit(1);
  }

  await connectDB();

  const demoEmail = "demo@applyflow.local";
  let user = await User.findOne({ email: demoEmail });
  if (!user) {
    const passwordHash = await bcrypt.hash("DemoPass123!", 12);
    user = await User.create({
      name: "Aulad Demo",
      email: demoEmail,
      passwordHash,
      emailVerified: new Date(),
      provider: "credentials",
      skills: [
        { name: "Linux", level: "Advanced" },
        { name: "Docker", level: "Advanced" },
        { name: "Kubernetes", level: "Intermediate" },
        { name: "AWS", level: "Intermediate" },
        { name: "Terraform", level: "Intermediate" },
      ],
    });
  }

  const userId = user._id;
  await Promise.all([
    Application.deleteMany({ userId }),
    Activity.deleteMany({ userId }),
    FollowUp.deleteMany({ userId }),
    Interview.deleteMany({ userId }),
    Contact.deleteMany({ userId }),
    DocumentItem.deleteMany({ userId }),
    InterviewQuestion.deleteMany({ userId }),
  ]);

  const doc = await DocumentItem.create({
    userId,
    name: "DevOps Engineer Resume",
    type: "Resume",
    version: "v2.4",
    externalUrl: "https://example.com/resume-v2.4.pdf",
    isDefault: true,
  });

  const contact = await Contact.create({
    userId,
    fullName: "Nadia Rahman",
    company: "CloudScale BD",
    designation: "Senior Technical Recruiter",
    email: "nadia@cloudscale.example.com",
    linkedinUrl: "https://linkedin.com/in/example",
  });

  const now = new Date();
  const app1 = await Application.create({
    userId,
    companyName: "CloudScale BD",
    jobTitle: "DevOps Engineer",
    location: "Dhaka",
    workMode: "Hybrid",
    jobType: "Full-time",
    jobSource: "LinkedIn",
    status: "Technical Interview",
    priority: "High",
    appliedAt: subDays(now, 10),
    expectedSalary: 140000,
    salaryCurrency: "BDT",
    salaryPeriod: "Monthly",
    requiredSkills: ["Linux", "Docker", "Kubernetes", "AWS", "Terraform"],
    resumeVersionId: doc._id,
    resumeVersionSnapshot: `${doc.name} (${doc.version})`,
    contactId: contact._id,
    hadResponse: true,
    hadInterview: true,
    firstResponseAt: subDays(now, 6),
  });

  await Application.create({
    userId,
    companyName: "FinTech Core",
    jobTitle: "Site Reliability Engineer",
    location: "Remote",
    workMode: "Remote",
    jobType: "Full-time",
    jobSource: "Indeed",
    status: "Applied",
    priority: "Medium",
    appliedAt: subDays(now, 3),
    expectedSalary: 160000,
    salaryCurrency: "BDT",
    salaryPeriod: "Monthly",
    requiredSkills: ["Kubernetes", "Prometheus", "Grafana", "Go"],
  });

  await Application.create({
    userId,
    companyName: "InfraOps Global",
    jobTitle: "Platform Engineer",
    location: "Singapore (Remote)",
    workMode: "Remote",
    jobType: "Full-time",
    jobSource: "Company Career Website",
    status: "Saved",
    priority: "High",
    deadlineAt: addDays(now, 5),
    requiredSkills: ["AWS", "Terraform", "Argo CD", "Helm"],
  });

  await FollowUp.create({
    userId,
    applicationId: app1._id,
    companyName: app1.companyName,
    jobTitle: app1.jobTitle,
    type: "Interview Thank-You",
    dueAt: addDays(now, 1),
    method: "Email",
    status: "Pending",
  });

  await Interview.create({
    userId,
    applicationId: app1._id,
    companyName: app1.companyName,
    jobTitle: app1.jobTitle,
    round: "Round 2",
    type: "Technical Interview",
    startAt: addDays(now, 2),
    endAt: addDays(now, 2),
    timezone: "Asia/Dhaka",
    interviewerName: "Tariq Hasan",
    meetingUrl: "https://meet.google.com/example-demo",
    status: "Scheduled",
  });

  await InterviewQuestion.create({
    userId,
    topic: "Kubernetes",
    difficulty: "Medium",
    company: "CloudScale BD",
    question: "How does a Kubernetes Service route traffic to Pods using kube-proxy?",
    answer: "kube-proxy watches Service/EndpointSlice objects and maintains iptables/IPVS rules on each node.",
  });

  console.log("Seed completed! Demo login: demo@applyflow.local / DemoPass123!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
