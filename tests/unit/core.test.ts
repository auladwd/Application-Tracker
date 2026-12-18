import { describe, expect, it } from "vitest";
import { applicationSchema } from "@/lib/validation/application";
import { interviewSchema } from "@/lib/validation/interview";
import {
  isSafeUrl,
  normalizeJobUrl,
  parseDateOnly,
  sanitizeCsvCell,
} from "@/lib/utils";
import { STATUS_CONFIG } from "@/constants/statuses";
import { renderEmailTemplate } from "@/constants/emailTemplates";
import { addBusinessDays } from "@/services/followup.service";

describe("Application validation & status config", () => {
  it("validates minimal required fields with defaults", () => {
    const res = applicationSchema.safeParse({
      companyName: "CloudScale",
      jobTitle: "DevOps Engineer",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.status).toBe("Applied");
      expect(res.data.priority).toBe("Medium");
      expect(res.data.salaryCurrency).toBe("BDT");
    }
  });

  it("rejects unsafe javascript: URLs", () => {
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeUrl("https://linkedin.com/jobs/view/123")).toBe(true);

    const res = applicationSchema.safeParse({
      companyName: "Acme",
      jobTitle: "SRE",
      jobUrl: "javascript:alert(1)",
    });
    expect(res.success).toBe(false);
  });

  it("excludes Saved status from submitted and active counts", () => {
    expect(STATUS_CONFIG.Saved.isSubmitted).toBe(false);
    expect(STATUS_CONFIG.Saved.isActive).toBe(false);
    expect(STATUS_CONFIG.Applied.isSubmitted).toBe(true);
    expect(STATUS_CONFIG.Applied.isActive).toBe(true);
    expect(STATUS_CONFIG.Rejected.isTerminal).toBe(true);
  });
});

describe("URL normalization & duplicate helpers", () => {
  it("strips tracking query parameters and trailing slashes", () => {
    const url =
      "https://Example.com/jobs/123/?utm_source=linkedin&trk=abc#section";
    expect(normalizeJobUrl(url)).toBe("https://example.com/jobs/123");
  });
});

describe("Business day & date-only calculations", () => {
  it("skips non-working days when adding business days", () => {
    // 2026-12-17 is Thursday. Working days Sun-Thu [0,1,2,3,4] -> Fri/Sat skipped
    const thursday = new Date("2026-12-17T09:00:00Z");
    const result = addBusinessDays(thursday, 1, [0, 1, 2, 3, 4]);
    expect(result.getUTCDay()).toBe(0); // Sunday
  });

  it("parses date-only strings at UTC noon to prevent day shifts", () => {
    const parsed = parseDateOnly("2026-12-18");
    expect(parsed?.toISOString()).toBe("2026-12-18T12:00:00.000Z");
  });
});

describe("CSV formula injection prevention", () => {
  it("prefixes dangerous leading characters with a single quote", () => {
    expect(sanitizeCsvCell("=cmd|'/C calc'!A0")).toBe(`"'=cmd|'/C calc'!A0"`);
    expect(sanitizeCsvCell("+1234")).toBe(`"'+1234"`);
    expect(sanitizeCsvCell("-SUM(A1)")).toBe(`"'-SUM(A1)"`);
    expect(sanitizeCsvCell("@mention")).toBe(`"'@mention"`);
    expect(sanitizeCsvCell("Normal Company")).toBe(`"Normal Company"`);
  });
});

describe("Interview date validation & email templates", () => {
  it("rejects interview where endAt is before startAt", () => {
    const res = interviewSchema.safeParse({
      applicationId: "507f1f77bcf86cd799439011",
      startAt: "2026-12-20T12:00:00",
      endAt: "2026-12-20T11:00:00",
    });
    expect(res.success).toBe(false);
  });

  it("renders email templates and handles missing variables gracefully", () => {
    const rendered = renderEmailTemplate(
      "Hi {{recruiterName}}, applying for {{jobTitle}} at {{companyName}}.",
      {
        recruiterName: "",
        jobTitle: "DevOps Engineer",
        companyName: "Vercel",
      }
    );
    expect(rendered).toBe(
      "Hi Hiring Team, applying for DevOps Engineer at Vercel."
    );
  });
});
