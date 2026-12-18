import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { SettingsClient } from "@/components/settings/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <SettingsClient
      profile={{
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        linkedinUrl: user.linkedinUrl || "",
        githubUrl: user.githubUrl || "",
        portfolioUrl: user.portfolioUrl || "",
        provider: user.provider || "credentials",
      }}
      preferences={{
        theme: user.preferences?.theme || "system",
        timezone: user.preferences?.timezone || "Asia/Dhaka",
        currency: user.preferences?.currency || "BDT",
        dateFormat: user.preferences?.dateFormat || "dd MMM yyyy",
        dailyGoal: user.preferences?.dailyGoal || 5,
        defaultView: user.preferences?.defaultView || "table",
        followUpIntervalDays: user.preferences?.followUpIntervalDays || 7,
        workingDays: user.preferences?.workingDays || [0, 1, 2, 3, 4],
        autoScheduleFollowUps:
          user.preferences?.autoScheduleFollowUps !== false,
        reminderRules: {
          firstFollowUpDays:
            user.preferences?.reminderRules?.firstFollowUpDays ?? 7,
          secondFollowUpDays:
            user.preferences?.reminderRules?.secondFollowUpDays ?? 7,
          interviewThankYouHours:
            user.preferences?.reminderRules?.interviewThankYouHours ?? 24,
          interviewResultBusinessDays:
            user.preferences?.reminderRules?.interviewResultBusinessDays ?? 5,
          noResponseReviewDays:
            user.preferences?.reminderRules?.noResponseReviewDays ?? 21,
          deadlineReminderDays:
            user.preferences?.reminderRules?.deadlineReminderDays ?? 1,
        },
        notificationPrefs: {
          inApp: user.preferences?.notificationPrefs?.inApp !== false,
          emailReminders:
            user.preferences?.notificationPrefs?.emailReminders !== false,
          interviewReminders:
            user.preferences?.notificationPrefs?.interviewReminders !== false,
          followUpReminders:
            user.preferences?.notificationPrefs?.followUpReminders !== false,
          deadlineReminders:
            user.preferences?.notificationPrefs?.deadlineReminders !== false,
          dailyDigest:
            user.preferences?.notificationPrefs?.dailyDigest === true,
        },
      }}
    />
  );
}
