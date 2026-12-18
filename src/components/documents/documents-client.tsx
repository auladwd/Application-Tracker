"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ExternalLink,
  FileText,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  createDocumentAction,
  deleteDocumentAction,
  setDefaultDocumentAction,
} from "@/actions/document.actions";
import { formatDateInTz, isSafeUrl } from "@/lib/utils";

export interface DocumentDTO {
  _id: string;
  name: string;
  type: string;
  version: string;
  externalUrl: string;
  description: string;
  isDefault: boolean;
  createdAt: string;
  usedCount: number;
}

const DOC_TYPES = [
  "Resume",
  "Cover Letter",
  "Certificate",
  "Portfolio",
  "GitHub Profile",
  "LinkedIn Profile",
  "Other",
] as const;

export function DocumentsClient({
  documents,
  timezone,
  dateFormat,
}: {
  documents: DocumentDTO[];
  timezone: string;
  dateFormat: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("Resume");
  const [version, setVersion] = useState("v1.0");
  const [externalUrl, setExternalUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createDocumentAction({
        name,
        type,
        version,
        externalUrl,
        description,
        isDefault,
      });
      if (!res.ok) {
        toast.error(res.error || "Failed to add document");
        return;
      }
      toast.success("Document saved");
      setName("");
      setExternalUrl("");
      setDescription("");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Documents</h2>
          <p className="text-xs text-muted-foreground">
            Manage resume versions, cover letters, certificates, and portfolio
            links.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Document
        </Button>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents added"
          description="Link your Google Drive, Notion, or GitHub resume and portfolio URLs."
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Document
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => {
            const bar =
              doc.type === "Resume"
                ? "from-indigo-500 to-violet-500"
                : doc.type === "Cover Letter"
                  ? "from-teal-500 to-emerald-500"
                  : "from-amber-500 to-orange-500";
            return (
            <Card key={doc._id} className="overflow-hidden hover:-translate-y-0.5 hover:shadow-md">
              <div className={`h-1 w-full bg-gradient-to-r ${bar}`} />
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold truncate">
                        {doc.name}
                      </p>
                      {doc.isDefault && (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {doc.type} · {doc.version} ·{" "}
                      {formatDateInTz(doc.createdAt, timezone, dateFormat)}
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={async () => {
                      await deleteDocumentAction(doc._id);
                      toast.success("Document removed");
                      router.refresh();
                    }}
                    aria-label="Delete document"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                  </Button>
                </div>

                {doc.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {doc.description}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted-foreground">
                    Used in {doc.usedCount} application(s)
                  </span>
                  <div className="flex gap-1.5">
                    {!doc.isDefault && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await setDefaultDocumentAction(doc._id);
                          toast.success("Set as default");
                          router.refresh();
                        }}
                      >
                        <Star className="h-3 w-3" />
                        Default
                      </Button>
                    )}
                    {isSafeUrl(doc.externalUrl) && (
                      <Button size="sm" asChild>
                        <a
                          href={doc.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Document Link</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Document Name *</Label>
              <Input
                placeholder="DevOps Resume - Cloud & K8s"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Version</Label>
                <Input
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>External URL *</Label>
              <Input
                type="url"
                placeholder="https://drive.google.com/..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
              />
              Set as default for this document type
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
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
