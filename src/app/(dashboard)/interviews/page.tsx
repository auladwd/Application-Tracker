import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { Interview } from "@/models/Interview";
import { InterviewQuestion } from "@/models/InterviewQuestion";
import { Application } from "@/models/Application";
import { InterviewsClient } from "@/components/interviews/interviews-client";

export const dynamic = "force-dynamic";

export default async function InterviewsPage() {
  const user = await requireUser();
  await connectDB();

  const [interviews, questions, applications] = await Promise.all([
    Interview.find({ userId: user._id }).sort({ startAt: 1 }).lean(),
    InterviewQuestion.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .lean(),
    Application.find({ userId: user._id, deletedAt: null, isArchived: false })
      .sort({ updatedAt: -1 })
      .select("companyName jobTitle")
      .lean(),
  ]);

  return (
    <InterviewsClient
      interviews={interviews.map((iv) => ({
        _id: iv._id.toString(),
        applicationId: iv.applicationId.toString(),
        companyName: iv.companyName,
        jobTitle: iv.jobTitle,
        round: iv.round,
        type: iv.type,
        startAt: new Date(iv.startAt).toISOString(),
        endAt: new Date(iv.endAt).toISOString(),
        timezone: iv.timezone,
        interviewerName: iv.interviewerName || "",
        meetingUrl: iv.meetingUrl || "",
        location: iv.location || "",
        prepNotes: iv.prepNotes || "",
        questionsAsked: iv.questionsAsked || "",
        status: iv.status,
      }))}
      questions={questions.map((q) => ({
        _id: q._id.toString(),
        question: q.question,
        answer: q.answer || "",
        topic: q.topic,
        difficulty: q.difficulty,
        company: q.company || "",
      }))}
      applications={applications.map((a) => ({
        _id: a._id.toString(),
        companyName: a.companyName,
        jobTitle: a.jobTitle,
      }))}
      timezone={user.preferences?.timezone || "Asia/Dhaka"}
    />
  );
}
