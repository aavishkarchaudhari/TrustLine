/**
 * ContactsPage — Phase 2 UI for managing trusted contacts.
 *
 * Features:
 * - List all contacts with their verified numbers, channels, and notes
 * - Add new contact via an inline slide-in form
 * - Edit existing contact
 * - Delete contact with confirmation
 * - Navigate back to Dashboard
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import type { ContactResponse, ContactCreate, ContactUpdate } from "../types";

/* ---- Helpers ---- */

const CHANNEL_LABELS: Record<string, string> = {
  cellular_call: "Phone Call",
  whatsapp: "WhatsApp",
  sms: "SMS",
  telegram: "Telegram",
  email: "Email",
  video_call: "Video Call",
};

function channelLabel(ch: string): string {
  return CHANNEL_LABELS[ch] ?? ch;
}

/* ============================================================
   ContactsPage
   ============================================================ */

export default function ContactsPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state: null = hidden; "new" = add form; contactId = edit form
  const [formTarget, setFormTarget] = useState<"new" | string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* ---- Data fetching ---- */

  const fetchContacts = useCallback(async () => {
    try {
      const data = await apiClient.listContacts();
      setContacts(data);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load contacts";
      if (msg.includes("401") || msg.includes("Unauthorized")) {
        apiClient.clearToken();
        navigate("/login", { replace: true });
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  /* ---- Delete ---- */

  const handleDelete = async (contactId: string) => {
    setDeleting(true);
    try {
      await apiClient.deleteContact(contactId);
      setContacts((prev) => prev.filter((c) => c.contact_id !== contactId));
      setDeleteTarget(null);
    } catch {
      setError("Failed to delete contact.");
    } finally {
      setDeleting(false);
    }
  };

  /* ---- Render ---- */

  const editingContact =
    formTarget && formTarget !== "new"
      ? contacts.find((c) => c.contact_id === formTarget) ?? null
      : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-900 to-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading contacts…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-900 to-slate-950">
      {/* ---- Header ---- */}
      <header className="border-b border-gray-800/50 bg-gray-950/60 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo + Back */}
          <div className="flex items-center gap-4">
            <button
              id="back-to-dashboard"
              onClick={() => navigate("/")}
              className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors duration-200 cursor-pointer text-sm"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 19.5 8.25 12l7.5-7.5"
                />
              </svg>
              Dashboard
            </button>
            <div className="w-px h-5 bg-gray-800" />
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.8"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
                  />
                </svg>
              </div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                Trusted Contacts
              </h1>
            </div>
          </div>

          {/* Add button */}
          <button
            id="add-contact-button"
            onClick={() => setFormTarget("new")}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/20 cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Add Contact
          </button>
        </div>
      </header>

      {/* ---- Main ---- */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Error banner */}
        {error && (
          <div className="mb-6 flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
            <svg
              className="w-4 h-4 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.8"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            </svg>
            {error}
            <button
              className="ml-auto text-red-400/60 hover:text-red-400 cursor-pointer"
              onClick={() => setError(null)}
            >
              ✕
            </button>
          </div>
        )}

        {/* Empty state */}
        {contacts.length === 0 && !formTarget && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-800/50 border border-gray-700/40 flex items-center justify-center mb-5">
              <svg
                className="w-8 h-8 text-gray-600"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-300 mb-2">
              No trusted contacts yet
            </h2>
            <p className="text-gray-500 text-sm max-w-sm leading-relaxed mb-6">
              Add people you trust — family, friends, bank contacts — so
              TrustLine can compare reported callers against them.
            </p>
            <button
              id="add-first-contact"
              onClick={() => setFormTarget("new")}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-all duration-200 cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              Add your first contact
            </button>
          </div>
        )}

        {/* Contact form (new or edit) */}
        {formTarget && (
          <div className="mb-8">
            <ContactForm
              existing={editingContact}
              onSave={async (data) => {
                try {
                  if (formTarget === "new") {
                    const created = await apiClient.createContact(
                      data as ContactCreate,
                    );
                    setContacts((prev) => [created, ...prev]);
                  } else {
                    const updated = await apiClient.updateContact(
                      formTarget,
                      data as ContactUpdate,
                    );
                    setContacts((prev) =>
                      prev.map((c) =>
                        c.contact_id === formTarget ? updated : c,
                      ),
                    );
                  }
                  setFormTarget(null);
                } catch (e: unknown) {
                  throw e; // bubble to form
                }
              }}
              onCancel={() => setFormTarget(null)}
            />
          </div>
        )}

        {/* Contact list */}
        {contacts.length > 0 && (
          <div className="space-y-4">
            <p className="text-sm text-gray-500 mb-1">
              {contacts.length} contact{contacts.length !== 1 ? "s" : ""}
            </p>
            {contacts.map((contact) => (
              <ContactCard
                key={contact.contact_id}
                contact={contact}
                onEdit={() => setFormTarget(contact.contact_id)}
                onDelete={() => setDeleteTarget(contact.contact_id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* ---- Delete confirmation modal ---- */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-gray-900 border border-gray-700/60 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-6 h-6 text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.8"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                />
              </svg>
            </div>
            <h3 className="text-white font-semibold text-center mb-2">
              Delete contact?
            </h3>
            <p className="text-gray-400 text-sm text-center mb-6">
              This will permanently remove{" "}
              <span className="text-white font-medium">
                {contacts.find((c) => c.contact_id === deleteTarget)
                  ?.display_name ?? "this contact"}
              </span>{" "}
              from your trusted contacts.
            </p>
            <div className="flex gap-3">
              <button
                id="cancel-delete"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600 transition-all duration-200 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="confirm-delete"
                onClick={() => handleDelete(deleteTarget)}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-all duration-200 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ContactCard
   ============================================================ */

function ContactCard({
  contact,
  onEdit,
  onDelete,
}: {
  contact: ContactResponse;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const initials = contact.display_name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="group bg-gray-800/30 backdrop-blur-sm border border-gray-700/40 rounded-2xl p-5 hover:border-gray-600/50 transition-all duration-300">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center shrink-0">
          <span className="text-blue-300 font-bold text-sm">{initials}</span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-1">
            <h3 className="font-semibold text-white text-base truncate">
              {contact.display_name}
            </h3>
            <span className="text-xs text-gray-500 shrink-0">
              {contact.relationship}
            </span>
          </div>

          {/* Numbers */}
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {contact.verified_numbers.map((num) => (
              <span
                key={num}
                className="inline-flex items-center gap-1 text-xs bg-gray-700/40 text-gray-300 px-2.5 py-1 rounded-lg font-mono"
              >
                <svg
                  className="w-3 h-3 text-gray-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 6.75Z"
                  />
                </svg>
                {num}
              </span>
            ))}
          </div>

          {/* Channels */}
          <div className="flex flex-wrap gap-1.5">
            {contact.preferred_channels.map((ch) => (
              <span
                key={ch}
                className="text-xs text-indigo-400 bg-indigo-500/10 border border-indigo-500/15 px-2.5 py-0.5 rounded-full"
              >
                {channelLabel(ch)}
              </span>
            ))}
          </div>

          {/* Notes */}
          {contact.notes && (
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              {contact.notes}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shrink-0">
          <button
            id={`edit-contact-${contact.contact_id}`}
            onClick={onEdit}
            className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200 cursor-pointer"
            title="Edit contact"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.8"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"
              />
            </svg>
          </button>
          <button
            id={`delete-contact-${contact.contact_id}`}
            onClick={onDelete}
            className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200 cursor-pointer"
            title="Delete contact"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.8"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ContactForm — shared add / edit form
   ============================================================ */

interface FormFields {
  display_name: string;
  relationship: string;
  numbers_raw: string; // comma-separated input
  channels: string[];
  notes: string;
}

const AVAILABLE_CHANNELS = [
  "cellular_call",
  "whatsapp",
  "sms",
  "telegram",
  "email",
  "video_call",
];

function ContactForm({
  existing,
  onSave,
  onCancel,
}: {
  existing: ContactResponse | null;
  onSave: (data: ContactCreate | ContactUpdate) => Promise<void>;
  onCancel: () => void;
}) {
  const [fields, setFields] = useState<FormFields>({
    display_name: existing?.display_name ?? "",
    relationship: existing?.relationship ?? "",
    numbers_raw: existing?.verified_numbers.join(", ") ?? "",
    channels: existing?.preferred_channels ?? ["cellular_call"],
    notes: existing?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isEdit = existing !== null;

  const toggleChannel = (ch: string) => {
    setFields((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const numbers = fields.numbers_raw
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean);

    if (!fields.display_name.trim()) {
      setFormError("Name is required.");
      return;
    }
    if (!fields.relationship.trim()) {
      setFormError("Relationship is required.");
      return;
    }
    if (numbers.length === 0) {
      setFormError("At least one phone number is required.");
      return;
    }
    if (fields.channels.length === 0) {
      setFormError("Select at least one channel.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        display_name: fields.display_name.trim(),
        relationship: fields.relationship.trim(),
        verified_numbers: numbers,
        preferred_channels: fields.channels,
        notes: fields.notes.trim() || undefined,
      };
      await onSave(payload);
    } catch (e: unknown) {
      setFormError(
        e instanceof Error ? e.message : "Failed to save contact.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-gray-800/40 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-6">
      <h2 className="text-white font-semibold mb-5">
        {isEdit ? "Edit Contact" : "Add New Contact"}
      </h2>

      {formError && (
        <div className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
          {formError}
        </div>
      )}

      <form id="contact-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              Full Name <span className="text-red-400">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              value={fields.display_name}
              onChange={(e) =>
                setFields((p) => ({ ...p, display_name: e.target.value }))
              }
              placeholder="Rohan Sharma"
              className="w-full bg-gray-900/60 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/30 transition-all"
            />
          </div>

          {/* Relationship */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              Relationship <span className="text-red-400">*</span>
            </label>
            <input
              id="contact-relationship"
              type="text"
              value={fields.relationship}
              onChange={(e) =>
                setFields((p) => ({ ...p, relationship: e.target.value }))
              }
              placeholder="Brother, Bank Manager…"
              className="w-full bg-gray-900/60 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/30 transition-all"
            />
          </div>
        </div>

        {/* Phone numbers */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">
            Phone Numbers <span className="text-red-400">*</span>
            <span className="text-gray-600 font-normal ml-1">
              (comma-separated; country code optional e.g. +91 98765 43210)
            </span>
          </label>
          <input
            id="contact-numbers"
            type="text"
            value={fields.numbers_raw}
            onChange={(e) =>
              setFields((p) => ({ ...p, numbers_raw: e.target.value }))
            }
            placeholder="+91 98765 43210, 9876543211"
            className="w-full bg-gray-900/60 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/30 transition-all font-mono"
          />
        </div>

        {/* Channels */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-2">
            Preferred Channels <span className="text-red-400">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_CHANNELS.map((ch) => {
              const active = fields.channels.includes(ch);
              return (
                <button
                  type="button"
                  key={ch}
                  id={`channel-${ch}`}
                  onClick={() => toggleChannel(ch)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-all duration-150 cursor-pointer ${
                    active
                      ? "bg-blue-500/20 border-blue-500/40 text-blue-300"
                      : "bg-gray-800/40 border-gray-700/40 text-gray-500 hover:text-gray-300 hover:border-gray-600/50"
                  }`}
                >
                  {channelLabel(ch)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">
            Notes{" "}
            <span className="text-gray-600 font-normal">(optional)</span>
          </label>
          <textarea
            id="contact-notes"
            value={fields.notes}
            onChange={(e) =>
              setFields((p) => ({ ...p, notes: e.target.value }))
            }
            placeholder="Any additional context…"
            rows={2}
            className="w-full bg-gray-900/60 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/30 transition-all resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            id="cancel-contact-form"
            onClick={onCancel}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600 transition-all duration-200 text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            id="save-contact-button"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-all duration-200 shadow-lg shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving…" : isEdit ? "Save Changes" : "Add Contact"}
          </button>
        </div>
      </form>
    </div>
  );
}
