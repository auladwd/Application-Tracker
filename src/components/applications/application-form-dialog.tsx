"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Loader2, AlertTriangle, Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  APPLICATION_STATUSES,
  CURRENCIES,
  JOB_SOURCES,
  JOB_TYPES,
  PRIORITIES,
  SALARY_PERIODS,
  WORK_MODES,
  type ApplicationStatus,
} from "@/constants/statuses";
import { SUGGESTED_DEVOPS_SKILLS } from "@/constants/skills";
import {
  createApplicationAction,
  updateApplicationAction,
} from "@/actions/application.actions";
import type { DuplicateMatch } from "@/services/duplicate.service";

export interface ApplicationFormValues {
  _id?: string;
  companyName: string;
  companyWebsite?: string;
  jobTitle: string;
  jobUrl?: string;
  jobRefId?: string;
  jobDescription?: string;
  location?: string;
  country?: string;
  workMode?: (typeof WORK_MODES)[number];
  jobType?: (typeof JOB_TYPES)[number];
  jobSource?: (typeof JOB_SOURCES)[number];
  requiredExperience?: string;
  requiredSkills?: string[];
  deadlineAt?: string;
  priority?: (typeof PRIORITIES)[number];
  status?: ApplicationStatus;
  appliedAt?: string;
  expectedSalary?: string | number;
  offeredSalary?: string | number;
  salaryCurrency?: (typeof CURRENCIES)[number];
  salaryPeriod?: (typeof SALARY_PERIODS)[number];
  noticePeriod?: string;
  coverLetter?: string;
  nextFollowUpAt?: string;
  notes?: string;
  tags?: string[];
}

export function ApplicationFormDialog({
  open,
  onOpenChange,
  initialData,
  defaultStatus = "Applied",
  defaultCurrency = "BDT",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: ApplicationFormValues | null;
  defaultStatus?: ApplicationStatus;
  defaultCurrency?: string;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialData?._id);
  const todayStr = new Date().toISOString().slice(0, 10);

  const [showAdvanced, setShowAdvanced] = useState(isEditing);
  const [loading, setLoading] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);

  const [companyName, setCompanyName] = useState(initialData?.companyName || "");
  const [jobTitle, setJobTitle] = useState(initialData?.jobTitle || "");
  const [status, setStatus] = useState<ApplicationStatus>(
    initialData?.status || defaultStatus
  );
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>(
    initialData?.priority || "Medium"
  );
  const [appliedAt, setAppliedAt] = useState(
    initialData?.appliedAt || (defaultStatus === "Saved" ? "" : todayStr)
  );
  const [jobUrl, setJobUrl] = useState(initialData?.jobUrl || "");
  const [companyWebsite, setCompanyWebsite] = useState(
    initialData?.companyWebsite || ""
  );
  const [jobRefId, setJobRefId] = useState(initialData?.jobRefId || "");
  const [location, setLocation] = useState(initialData?.location || "");
  const [country, setCountry] = useState(initialData?.country || "");
  const [workMode, setWorkMode] = useState<(typeof WORK_MODES)[number]>(
    initialData?.workMode || "Remote"
  );
  const [jobType, setJobType] = useState<(typeof JOB_TYPES)[number]>(
    initialData?.jobType || "Full-time"
  );
  const [jobSource, setJobSource] = useState<(typeof JOB_SOURCES)[number]>(
    initialData?.jobSource || "LinkedIn"
  );
  const [requiredExperience, setRequiredExperience] = useState(
    initialData?.requiredExperience || ""
  );
  const [requiredSkills, setRequiredSkills] = useState<string[]>(
    initialData?.requiredSkills || []
  );
  const [skillInput, setSkillInput] = useState("");
  const [deadlineAt, setDeadlineAt] = useState(initialData?.deadlineAt || "");
  const [expectedSalary, setExpectedSalary] = useState(
    initialData?.expectedSalary?.toString() || ""
  );
  const [offeredSalary, setOfferedSalary] = useState(
    initialData?.offeredSalary?.toString() || ""
  );
  const [salaryCurrency, setSalaryCurrency] = useState(
    initialData?.salaryCurrency || defaultCurrency || "BDT"
  );
  const [salaryPeriod, setSalaryPeriod] = useState<(typeof SALARY_PERIODS)[number]>(
    initialData?.salaryPeriod || "Monthly"
  );
  const [noticePeriod, setNoticePeriod] = useState(
    initialData?.noticePeriod || ""
  );
  const [nextFollowUpAt, setNextFollowUpAt] = useState(
    initialData?.nextFollowUpAt || ""
  );
  const [jobDescription, setJobDescription] = useState(
    initialData?.jobDescription || ""
  );
  const [notes, setNotes] = useState(initialData?.notes || "");

  function addSkill(skill: string) {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (!requiredSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setRequiredSkills([...requiredSkills, trimmed]);
    }
    setSkillInput("");
  }

  async function submitForm(forceCreate = false) {
    setLoading(true);
    try {
      const payload = {
        companyName,
        companyWebsite,
        jobTitle,
        jobUrl,
        jobRefId,
        jobDescription,
        location,
        country,
        workMode,
        jobType,
        jobSource,
        requiredExperience,
        requiredSkills,
        deadlineAt: deadlineAt || null,
        priority,
        status,
        appliedAt: appliedAt || null,
        expectedSalary: expectedSalary ? Number(expectedSalary) : null,
        offeredSalary: offeredSalary ? Number(offeredSalary) : null,
        salaryCurrency,
        salaryPeriod,
        noticePeriod,
        nextFollowUpAt: nextFollowUpAt || null,
        notes,
        tags: [],
        forceCreate,
      };

      const res = isEditing
        ? await updateApplicationAction(initialData!._id!, payload)
        : await createApplicationAction(payload);

      if (
        "duplicates" in res &&
        Array.isArray(res.duplicates) &&
        res.duplicates.length > 0
      ) {
        setDuplicates(res.duplicates as DuplicateMatch[]);
        return;
      }

      if (!res.ok) {
        toast.error(res.error || "Failed to save application");
        return;
      }

      toast.success(isEditing ? "Application updated" : "Application saved");
      setDuplicates([]);
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Application" : "Add Job Application"}
          </DialogTitle>
          <DialogDescription>
            Quickly log a job application or expand advanced details.
          </DialogDescription>
        </DialogHeader>

        {duplicates.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-warning" />
              <div className="space-y-1.5 flex-1">
                <p className="font-semibold">Potential duplicate detected</p>
                {duplicates.map((d) => (
                  <p key={d._id}>
                    {d.companyName} – {d.jobTitle} ({d.status}) ·{" "}
                    <span className="opacity-80">{d.reason}</span>
                  </p>
                ))}
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setDuplicates([])}
                  >
                    Review
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => submitForm(true)}
                    disabled={loading}
                  >
                    Continue Anyway
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitForm(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="companyName">Company Name *</Label>
              <Input
                id="companyName"
                placeholder="e.g. Pathao, Brain Station 23, Vercel"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobTitle">Job Title *</Label>
              <Input
                id="jobTitle"
                placeholder="e.g. Senior DevOps Engineer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as ApplicationStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) =>
                  setPriority(v as (typeof PRIORITIES)[number])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appliedAt">Application Date</Label>
              <Input
                id="appliedAt"
                type="date"
                value={appliedAt}
                onChange={(e) => setAppliedAt(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobUrl">Job Circular URL</Label>
              <Input
                id="jobUrl"
                type="url"
                placeholder="https://..."
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
              />
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-between border border-dashed border-border"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <span>Advanced Details (Salary, Skills, Source, Description)</span>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>

          {showAdvanced && (
            <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Job Source</Label>
                  <Select
                    value={jobSource}
                    onValueChange={(v) =>
                      setJobSource(v as (typeof JOB_SOURCES)[number])
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {JOB_SOURCES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Work Mode</Label>
                  <Select
                    value={workMode}
                    onValueChange={(v) =>
                      setWorkMode(v as (typeof WORK_MODES)[number])
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WORK_MODES.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Job Type</Label>
                  <Select
                    value={jobType}
                    onValueChange={(v) =>
                      setJobType(v as (typeof JOB_TYPES)[number])
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {JOB_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="Dhaka / Remote"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    placeholder="Bangladesh"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="deadlineAt">Application Deadline</Label>
                  <Input
                    id="deadlineAt"
                    type="date"
                    value={deadlineAt}
                    onChange={(e) => setDeadlineAt(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="expectedSalary">Expected Salary</Label>
                  <Input
                    id="expectedSalary"
                    type="number"
                    min="0"
                    placeholder="120000"
                    value={expectedSalary}
                    onChange={(e) => setExpectedSalary(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="offeredSalary">Offered Salary</Label>
                  <Input
                    id="offeredSalary"
                    type="number"
                    min="0"
                    value={offeredSalary}
                    onChange={(e) => setOfferedSalary(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <Select
                    value={salaryCurrency}
                    onValueChange={setSalaryCurrency}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Period</Label>
                  <Select
                    value={salaryPeriod}
                    onValueChange={(v) =>
                      setSalaryPeriod(v as (typeof SALARY_PERIODS)[number])
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SALARY_PERIODS.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="jobRefId">Job Reference ID</Label>
                  <Input
                    id="jobRefId"
                    placeholder="REQ-2026-01"
                    value={jobRefId}
                    onChange={(e) => setJobRefId(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="requiredExperience">Experience</Label>
                  <Input
                    id="requiredExperience"
                    placeholder="3-5 years"
                    value={requiredExperience}
                    onChange={(e) => setRequiredExperience(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="nextFollowUpAt">Next Follow-up</Label>
                  <Input
                    id="nextFollowUpAt"
                    type="date"
                    value={nextFollowUpAt}
                    onChange={(e) => setNextFollowUpAt(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Required Skills</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add skill (e.g. Kubernetes, Terraform)"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill(skillInput);
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => addSkill(skillInput)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {requiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {requiredSkills.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() =>
                            setRequiredSkills(requiredSkills.filter((x) => x !== s))
                          }
                          className="hover:text-danger cursor-pointer"
                          aria-label={`Remove ${s}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-1">
                  {SUGGESTED_DEVOPS_SKILLS.slice(0, 12).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="rounded border border-border bg-surface px-1.5 py-0.5 text-[11px] text-muted-foreground hover:border-primary hover:text-primary cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="companyWebsite">Company Website</Label>
                  <Input
                    id="companyWebsite"
                    type="url"
                    placeholder="https://company.com"
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="noticePeriod">Notice Period</Label>
                  <Input
                    id="noticePeriod"
                    placeholder="1 Month"
                    value={noticePeriod}
                    onChange={(e) => setNoticePeriod(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jobDescription">Job Description Snapshot</Label>
                <Textarea
                  id="jobDescription"
                  rows={3}
                  placeholder="Paste key responsibilities and requirements..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">Personal Notes</Label>
                <Textarea
                  id="notes"
                  rows={2}
                  placeholder="Referral notes, salary expectations, interview prep..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Save Application"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
