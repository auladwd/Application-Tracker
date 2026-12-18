import React from "react";
import { requireUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db/connect";
import { Contact } from "@/models/Contact";
import { Application } from "@/models/Application";
import { ContactsClient } from "@/components/contacts/contacts-client";

export const dynamic = "force-dynamic";

export default async function ContactsPage() {
  const user = await requireUser();
  await connectDB();

  const [contacts, appCounts] = await Promise.all([
    Contact.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    Application.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId: user._id,
          deletedAt: null,
          contactId: { $ne: null },
        },
      },
      { $group: { _id: { $toString: "$contactId" }, count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(appCounts.map((c) => [c._id, c.count]));

  return (
    <ContactsClient
      contacts={contacts.map((c) => ({
        _id: c._id.toString(),
        fullName: c.fullName,
        company: c.company,
        designation: c.designation || "",
        email: c.email || "",
        phone: c.phone || "",
        linkedinUrl: c.linkedinUrl || "",
        companyWebsite: c.companyWebsite || "",
        careerPage: c.careerPage || "",
        notes: c.notes || "",
        relatedAppsCount: countMap.get(c._id.toString()) ?? 0,
      }))}
    />
  );
}
