"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Copy,
  Edit,
  ExternalLink,
  Mail,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  createContactAction,
  deleteContactAction,
  updateContactAction,
} from "@/actions/contact.actions";
import { isSafeUrl } from "@/lib/utils";

export interface ContactDTO {
  _id: string;
  fullName: string;
  company: string;
  designation: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  companyWebsite: string;
  careerPage: string;
  notes: string;
  relatedAppsCount: number;
}

export function ContactsClient({ contacts }: { contacts: ContactDTO[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ContactDTO | null>(null);

  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (!search.trim()) return contacts;
    const s = search.toLowerCase();
    return contacts.filter(
      (c) =>
        c.fullName.toLowerCase().includes(s) ||
        c.company.toLowerCase().includes(s) ||
        c.email.toLowerCase().includes(s)
    );
  }, [contacts, search]);

  function openNew() {
    setEditing(null);
    setFullName("");
    setCompany("");
    setDesignation("");
    setEmail("");
    setPhone("");
    setLinkedinUrl("");
    setCompanyWebsite("");
    setNotes("");
    setDialogOpen(true);
  }

  function openEdit(c: ContactDTO) {
    setEditing(c);
    setFullName(c.fullName);
    setCompany(c.company);
    setDesignation(c.designation);
    setEmail(c.email);
    setPhone(c.phone);
    setLinkedinUrl(c.linkedinUrl);
    setCompanyWebsite(c.companyWebsite);
    setNotes(c.notes);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName,
        company,
        designation,
        email,
        phone,
        linkedinUrl,
        companyWebsite,
        notes,
      };
      const res = editing
        ? await updateContactAction(editing._id, payload)
        : await createContactAction(payload);
      if (!res.ok) {
        toast.error(res.error || "Failed to save contact");
        return;
      }
      toast.success(editing ? "Contact updated" : "Contact added");
      setDialogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Contacts</h2>
          <p className="text-xs text-muted-foreground">
            Manage recruiters, hiring managers, and referral contacts.
          </p>
        </div>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add Contact
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search contacts by name, company, or email..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No contacts yet"
          description="Save recruiter emails, LinkedIn profiles, and hiring manager details."
          action={
            <Button size="sm" onClick={openNew}>
              <Plus className="h-4 w-4" />
              Add Contact
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c, idx) => {
            const gradients = [
              "from-indigo-500 to-violet-500",
              "from-fuchsia-500 to-pink-500",
              "from-sky-500 to-cyan-500",
              "from-emerald-500 to-teal-500",
              "from-amber-500 to-orange-500",
            ];
            const grad = gradients[idx % gradients.length];
            return (
            <Card key={c._id} className="overflow-hidden hover:-translate-y-0.5 hover:shadow-md">
              <div className={`h-1 w-full bg-gradient-to-r ${grad}`} />
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${grad} text-xs font-bold text-white shadow-xs`}>
                      {c.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {c.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {c.designation ? `${c.designation} · ` : ""}
                        {c.company}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => openEdit(c)}
                      aria-label="Edit contact"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={async () => {
                        await deleteContactAction(c._id);
                        toast.success("Contact deleted");
                        router.refresh();
                      }}
                      aria-label="Delete contact"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </div>

                {c.email && (
                  <div className="flex items-center justify-between text-xs bg-muted/40 rounded-lg px-2.5 py-1.5">
                    <span className="truncate">{c.email}</span>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(c.email);
                          toast.success("Email copied");
                        }}
                        className="p-1 hover:text-primary cursor-pointer"
                        title="Copy email"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <a
                        href={`mailto:${encodeURIComponent(c.email)}`}
                        className="p-1 hover:text-primary"
                        title="Send email"
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}

                {c.notes && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {c.notes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                  <span>{c.relatedAppsCount} linked application(s)</span>
                  {c.linkedinUrl && isSafeUrl(c.linkedinUrl) && (
                    <a
                      href={c.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      LinkedIn <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Contact" : "Add Contact"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Full Name *</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Company *</Label>
                <Input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Designation</Label>
                <Input
                  placeholder="Technical Recruiter"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>LinkedIn URL</Label>
              <Input
                type="url"
                placeholder="https://linkedin.com/in/..."
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
