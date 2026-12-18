"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Download,
  KeyRound,
  LogOut,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CURRENCIES } from "@/constants/statuses";
import {
  clearApplicationDataAction,
  updatePreferencesAction,
  updateProfileAction,
} from "@/actions/settings.actions";
import {
  changePasswordAction,
  deleteAccountAction,
} from "@/actions/auth.actions";

interface SettingsProps {
  profile: {
    name: string;
    email: string;
    phone: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    provider: "credentials" | "google";
  };
  preferences: {
    theme: "light" | "dark" | "system";
    timezone: string;
    currency: string;
    dateFormat: string;
    dailyGoal: number;
    defaultView: "table" | "kanban";
    followUpIntervalDays: number;
    workingDays: number[];
    autoScheduleFollowUps: boolean;
    reminderRules: {
      firstFollowUpDays: number;
      secondFollowUpDays: number;
      interviewThankYouHours: number;
      interviewResultBusinessDays: number;
      noResponseReviewDays: number;
      deadlineReminderDays: number;
    };
    notificationPrefs: {
      inApp: boolean;
      emailReminders: boolean;
      interviewReminders: boolean;
      followUpReminders: boolean;
      deadlineReminders: boolean;
      dailyDigest: boolean;
    };
  };
}

function parseCsvLines(text: string): Array<Record<string, string>> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (line: string) => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
}

export function SettingsClient({ profile, preferences }: SettingsProps) {
  const router = useRouter();
  const { setTheme } = useTheme();

  // Profile state
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl);
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl);
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolioUrl);
  const [savingProfile, setSavingProfile] = useState(false);

  // Preferences state
  const [prefs, setPrefs] = useState(preferences);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [clearDataOpen, setClearDataOpen] = useState(false);

  // Import state
  const [importPreview, setImportPreview] = useState<
    Array<{
      companyName: string;
      jobTitle: string;
      status: string;
      appliedAt?: string;
      jobUrl?: string;
      location?: string;
    }>
  >([]);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    imported: number;
    skipped: number;
    failed: number;
    errors: Array<{ row: number; message: string }>;
  } | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfileAction({
        name,
        phone,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
      });
      if (!res.ok) {
        toast.error(res.error || "Failed to update profile");
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePreferences() {
    setSavingPrefs(true);
    try {
      const res = await updatePreferencesAction(prefs);
      if (!res.ok) {
        toast.error(res.error || "Failed to save preferences");
        return;
      }
      setTheme(prefs.theme);
      toast.success("Preferences saved");
      router.refresh();
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await changePasswordAction({ currentPassword, newPassword });
    if (!res.ok) {
      toast.error(res.error || "Failed to change password");
      return;
    }
    toast.success("Password changed. Please sign in again.");
    await signOut({ callbackUrl: "/login" });
  }

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const parsed = parseCsvLines(text);
      const mapped = parsed.map((r) => ({
        companyName: r["company name"] || r["company"] || "",
        jobTitle: r["job title"] || r["title"] || r["position"] || "",
        status: r["status"] || "Applied",
        appliedAt: r["applied date"] || r["appliedat"] || "",
        jobUrl: r["job url"] || r["url"] || "",
        location: r["location"] || "",
      }));
      setImportPreview(mapped);
      setImportSummary(null);
    };
    reader.readAsText(file);
  }

  async function handleImportSubmit() {
    if (importPreview.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: importPreview, skipDuplicates: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Import failed");
        return;
      }
      setImportSummary(data);
      toast.success(`Imported ${data.imported} application(s)`);
      router.refresh();
    } finally {
      setImporting(false);
    }
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="text-xs text-muted-foreground">
          Manage your profile, preferences, reminders, security, and data
          backups.
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="data">Data Management</TabsTrigger>
        </TabsList>

        {/* Profile */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSaveProfile}
                className="space-y-4 max-w-xl"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input value={profile.email} disabled />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>LinkedIn URL</Label>
                    <Input
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>GitHub URL</Label>
                    <Input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Portfolio URL</Label>
                    <Input
                      type="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={savingProfile}>
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences */}
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Application & Workflow Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Theme</Label>
                  <Select
                    value={prefs.theme}
                    onValueChange={(v) =>
                      setPrefs({
                        ...prefs,
                        theme: v as "light" | "dark" | "system",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">System</SelectItem>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Timezone</Label>
                  <Select
                    value={prefs.timezone}
                    onValueChange={(v) => setPrefs({ ...prefs, timezone: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Dhaka">Asia/Dhaka</SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="Asia/Singapore">Asia/Singapore</SelectItem>
                      <SelectItem value="Europe/London">Europe/London</SelectItem>
                      <SelectItem value="America/New_York">
                        America/New_York
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Default Currency</Label>
                  <Select
                    value={prefs.currency}
                    onValueChange={(v) => setPrefs({ ...prefs, currency: v })}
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
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Date Format</Label>
                  <Select
                    value={prefs.dateFormat}
                    onValueChange={(v) => setPrefs({ ...prefs, dateFormat: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dd MMM yyyy">dd MMM yyyy</SelectItem>
                      <SelectItem value="yyyy-MM-dd">yyyy-MM-dd</SelectItem>
                      <SelectItem value="MM/dd/yyyy">MM/dd/yyyy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Daily Application Goal</Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={prefs.dailyGoal}
                    onChange={(e) =>
                      setPrefs({ ...prefs, dailyGoal: Number(e.target.value) })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Default View</Label>
                  <Select
                    value={prefs.defaultView}
                    onValueChange={(v) =>
                      setPrefs({
                        ...prefs,
                        defaultView: v as "table" | "kanban",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="table">Table</SelectItem>
                      <SelectItem value="kanban">Kanban</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Working Days (for business-day follow-up rules)</Label>
                <div className="flex flex-wrap gap-2">
                  {dayNames.map((d, idx) => {
                    const active = prefs.workingDays.includes(idx);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? prefs.workingDays.filter((x) => x !== idx)
                            : [...prefs.workingDays, idx].sort();
                          if (next.length > 0) {
                            setPrefs({ ...prefs, workingDays: next });
                          }
                        }}
                        className={`rounded-lg border px-3 py-1 text-xs font-medium cursor-pointer ${
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">
                    Automatic Follow-up Scheduling
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Automatically schedule follow-ups after submitting or
                    interviewing.
                  </p>
                </div>
                <Switch
                  checked={prefs.autoScheduleFollowUps}
                  onCheckedChange={(v) =>
                    setPrefs({ ...prefs, autoScheduleFollowUps: v })
                  }
                />
              </div>

              <Button onClick={handleSavePreferences} disabled={savingPrefs}>
                Save Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 max-w-xl">
              {(
                [
                  ["inApp", "In-app notifications"],
                  ["emailReminders", "Email reminders (via Resend)"],
                  ["interviewReminders", "Upcoming interview reminders"],
                  ["followUpReminders", "Follow-up due & overdue alerts"],
                  ["deadlineReminders", "Application deadline alerts"],
                  ["dailyDigest", "Daily summary digest"],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <span className="text-sm">{label}</span>
                  <Switch
                    checked={prefs.notificationPrefs[key]}
                    onCheckedChange={(val) =>
                      setPrefs({
                        ...prefs,
                        notificationPrefs: {
                          ...prefs.notificationPrefs,
                          [key]: val,
                        },
                      })
                    }
                  />
                </div>
              ))}
              <Button onClick={handleSavePreferences} disabled={savingPrefs}>
                Save Notification Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security" className="space-y-4">
          {profile.provider === "credentials" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4" />
                  Change Password
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleChangePassword}
                  className="space-y-3 max-w-md"
                >
                  <div className="space-y-1.5">
                    <Label>Current Password</Label>
                    <Input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>New Password</Label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit">Update Password</Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Session & Account</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
              <Button
                variant="destructive"
                onClick={() => setDeleteAccountOpen(true)}
              >
                <ShieldAlert className="h-4 w-4" />
                Delete Account
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Management */}
        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Export Backups</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="outline" asChild>
                <a href="/api/export?format=csv">
                  <Download className="h-4 w-4" />
                  Export Applications CSV
                </a>
              </Button>
              <Button variant="outline" asChild>
                <a href="/api/export?format=json">
                  <Download className="h-4 w-4" />
                  Export Full JSON Backup
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Import Applications from CSV</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Upload a CSV file with headers such as{" "}
                <code>Company Name, Job Title, Status, Applied Date, Job URL, Location</code>.
                Duplicates are automatically skipped.
              </p>
              <Input type="file" accept=".csv" onChange={handleCsvFile} />

              {importPreview.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-medium">
                    Preview: {importPreview.length} row(s) ready
                  </p>
                  <Button
                    size="sm"
                    onClick={handleImportSubmit}
                    disabled={importing}
                  >
                    <Upload className="h-4 w-4" />
                    {importing ? "Importing..." : "Confirm Import"}
                  </Button>
                </div>
              )}

              {importSummary && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs space-y-1">
                  <p>
                    <strong>Imported:</strong> {importSummary.imported} ·{" "}
                    <strong>Skipped duplicates:</strong>{" "}
                    {importSummary.skipped} · <strong>Failed:</strong>{" "}
                    {importSummary.failed}
                  </p>
                  {importSummary.errors.map((err) => (
                    <p key={err.row} className="text-danger">
                      Row {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-danger/40">
            <CardHeader>
              <CardTitle className="text-danger">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="destructive"
                onClick={() => setClearDataOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Clear All Application Data
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={clearDataOpen}
        onOpenChange={setClearDataOpen}
        title="Clear all application data?"
        description="This will permanently delete all your applications, follow-ups, interviews, and activity timelines. Your account will remain active."
        confirmLabel="Clear All Data"
        onConfirm={async () => {
          await clearApplicationDataAction();
          setClearDataOpen(false);
          toast.success("All application data cleared");
          router.refresh();
        }}
      />

      {deleteAccountOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 space-y-4 shadow-lg">
            <h3 className="text-lg font-semibold text-danger">
              Delete Account Permanently
            </h3>
            <p className="text-xs text-muted-foreground">
              All your applications, contacts, documents, interviews, and
              account data will be permanently deleted.
            </p>
            {profile.provider === "credentials" && (
              <div className="space-y-1.5">
                <Label>Confirm Password</Label>
                <Input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setDeleteAccountOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  const res = await deleteAccountAction(deletePassword);
                  if (!res.ok) {
                    toast.error(res.error || "Unable to delete account");
                    return;
                  }
                  toast.success("Account deleted");
                  router.push("/login");
                }}
              >
                Delete Permanently
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
