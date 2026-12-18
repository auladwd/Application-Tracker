export interface DefaultEmailTemplate {
  key: string;
  name: string;
  subject: string;
  body: string;
}

export const DEFAULT_EMAIL_TEMPLATES: DefaultEmailTemplate[] = [
  {
    key: "application_followup",
    name: "Application Follow-up",
    subject: "Following up on {{jobTitle}} application – {{candidateName}}",
    body: `Hi {{recruiterName}},

I hope you are doing well. I recently applied for the {{jobTitle}} position at {{companyName}} on {{applicationDate}} and wanted to follow up to reiterate my strong interest in the role.

With hands-on experience in cloud infrastructure, CI/CD automation, containerization, and production reliability, I would welcome the opportunity to discuss how my background aligns with your team's goals.

Thank you for your time and consideration.

Best regards,
{{candidateName}}
{{candidateEmail}}
{{candidatePhone}}`,
  },
  {
    key: "second_followup",
    name: "Second Follow-up",
    subject: "Checking in: {{jobTitle}} role at {{companyName}}",
    body: `Hi {{recruiterName}},

I wanted to briefly check in regarding my application for the {{jobTitle}} position at {{companyName}}, submitted on {{applicationDate}}.

I remain very enthusiastic about joining {{companyName}} and would be glad to share any additional information or schedule a quick call at your convenience.

Best regards,
{{candidateName}}
{{candidateEmail}}`,
  },
  {
    key: "interview_thank_you",
    name: "Interview Thank-You",
    subject: "Thank you – {{jobTitle}} interview at {{companyName}}",
    body: `Hi {{recruiterName}},

Thank you for taking the time to speak with me on {{interviewDate}} regarding the {{jobTitle}} position at {{companyName}}.

I truly enjoyed learning more about your infrastructure challenges and engineering culture. Our conversation reinforced my excitement about contributing to the team.

Please let me know if there is anything else I can provide as you move forward with the next steps.

Best regards,
{{candidateName}}
{{candidateEmail}}`,
  },
  {
    key: "interview_result_inquiry",
    name: "Interview Result Inquiry",
    subject: "Following up after {{jobTitle}} interview – {{candidateName}}",
    body: `Hi {{recruiterName}},

I hope your week is going well. I am writing to follow up on my {{jobTitle}} interview on {{interviewDate}} and ask if there are any updates regarding the hiring timeline.

I remain very excited about the opportunity at {{companyName}} and look forward to hearing from you.

Best regards,
{{candidateName}}
{{candidateEmail}}`,
  },
  {
    key: "interview_reschedule",
    name: "Interview Rescheduling",
    subject: "Request to reschedule {{jobTitle}} interview – {{candidateName}}",
    body: `Hi {{recruiterName}},

Thank you for scheduling the {{jobTitle}} interview on {{interviewDate}}. Unfortunately, an unavoidable conflict has come up, and I would like to kindly request rescheduling our session.

Could we move it to another time that works best for you and the panel? I apologize for any inconvenience and appreciate your flexibility.

Best regards,
{{candidateName}}
{{candidatePhone}}`,
  },
  {
    key: "offer_acceptance",
    name: "Offer Acceptance",
    subject: "Accepting Offer: {{jobTitle}} at {{companyName}}",
    body: `Hi {{recruiterName}},

I am thrilled to formally accept the offer for the {{jobTitle}} position at {{companyName}}. Thank you for your support throughout the interview process.

Please share any onboarding paperwork or next steps I should complete ahead of my start date.

Warm regards,
{{candidateName}}
{{candidateEmail}}
{{candidatePhone}}`,
  },
  {
    key: "offer_clarification",
    name: "Offer Clarification",
    subject: "Questions regarding {{jobTitle}} offer – {{candidateName}}",
    body: `Hi {{recruiterName}},

Thank you very much for extending the offer for the {{jobTitle}} role at {{companyName}}. I am very excited about the opportunity.

Before finalizing, could you please clarify a few details regarding the compensation structure, benefits, and expected start date?

I appreciate your time and look forward to speaking soon.

Best regards,
{{candidateName}}
{{candidateEmail}}`,
  },
];

export function renderEmailTemplate(
  template: string,
  variables: Record<string, string | undefined | null>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = variables[key];
    if (value && value.trim().length > 0) return value.trim();
    const fallbacks: Record<string, string> = {
      recruiterName: "Hiring Team",
      candidateName: "Candidate",
      companyName: "your company",
      jobTitle: "the position",
      applicationDate: "recently",
      interviewDate: "our recent interview",
      candidateEmail: "",
      candidatePhone: "",
    };
    return fallbacks[key] ?? "";
  });
}
