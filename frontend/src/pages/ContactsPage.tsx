/**
 * ContactsPage — Phase 2 UI for managing trusted contacts in light-theme SaaS design.
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { ImportContactsModal } from "../components/ImportContactsModal";
import { apiClient } from "../api/client";
import type { ContactResponse, ContactCreate, ContactUpdate } from "../types";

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

export default function ContactsPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formTarget, setFormTarget] = useState<"new" | string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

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

  const editingContact =
    formTarget && formTarget !== "new"
      ? contacts.find((c) => c.contact_id === formTarget) ?? null
      : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Loading Contacts…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Phase 2 Trusted Directory
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Trusted Contacts Registry
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Verified phone numbers used to detect impersonation and calculate baseline relationship scores.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <button
              id="import-contacts-button"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Import from Google</span>
            </button>

            <button
              id="add-contact-button"
              onClick={() => setFormTarget("new")}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm shadow-blue-600/25 transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Add Contact
            </button>
          </div>
        </div>

        {/* Success toast */}
        {successToast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">✓</span>
              <span className="font-medium">{successToast}</span>
            </div>
            <button onClick={() => setSuccessToast(null)} className="text-emerald-700 font-bold hover:underline">
              ✕
            </button>
          </div>
        )}

        {/* Error notice */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-red-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-600 font-bold hover:underline">
              ✕
            </button>
          </div>
        )}

        {/* Empty state */}
        {contacts.length === 0 && !formTarget && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-md mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center mb-4">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-slate-900">No Trusted Contacts Saved</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Add verified phone numbers of family, bank representatives, or executives. TrustLine uses this directory to detect spoofed calls.
            </p>
            <button
              onClick={() => setFormTarget("new")}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            >
              Add Your First Contact
            </button>
          </div>
        )}

        {/* Form Modal / Accordion */}
        {formTarget && (
          <ContactForm
            existing={editingContact}
            onSave={async (data) => {
              if (formTarget === "new") {
                const created = await apiClient.createContact(data as ContactCreate);
                setContacts((prev) => [created, ...prev]);
              } else {
                const updated = await apiClient.updateContact(formTarget, data as ContactUpdate);
                setContacts((prev) =>
                  prev.map((c) => (c.contact_id === formTarget ? updated : c))
                );
              }
              setFormTarget(null);
            }}
            onCancel={() => setFormTarget(null)}
          />
        )}

        {/* Contact List Cards */}
        {contacts.length > 0 && (
          <div className="space-y-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              {contacts.length} Registered Contact{contacts.length !== 1 ? "s" : ""}
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contacts.map((contact) => (
                <ContactCard
                  key={contact.contact_id}
                  contact={contact}
                  onEdit={() => setFormTarget(contact.contact_id)}
                  onDelete={() => setDeleteTarget(contact.contact_id)}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-sm w-full shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center">
              Delete Contact?
            </h3>
            <p className="text-xs text-slate-500 text-center mt-1 leading-relaxed">
              This will remove{" "}
              <strong>
                {contacts.find((c) => c.contact_id === deleteTarget)?.display_name || "this contact"}
              </strong>{" "}
              from your trusted directory.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteTarget)}
                disabled={deleting}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Contacts Modal */}
      {isImportModalOpen && (
        <ImportContactsModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onSuccess={(count) => {
            setSuccessToast(`Successfully imported ${count} trusted contact${count === 1 ? "" : "s"}!`);
            fetchContacts();
          }}
        />
      )}
    </div>
  );
}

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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#1976D2] text-white font-bold text-sm flex items-center justify-center shadow-sm">
              {initials}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {contact.display_name}
              </h3>
              <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                {contact.relationship}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onEdit}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Edit contact"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Delete contact"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Numbers list */}
        <div className="space-y-1 mb-3">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Verified Numbers
          </span>
          <div className="flex flex-wrap gap-1.5">
            {contact.verified_numbers.map((num) => (
              <span
                key={num}
                className="inline-flex items-center gap-1 text-xs font-mono font-medium bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-lg text-slate-800"
              >
                <svg className="w-3 h-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                {num}
              </span>
            ))}
          </div>
        </div>

        {/* Channels */}
        <div className="flex flex-wrap gap-1 mb-2">
          {contact.preferred_channels.map((ch) => (
            <span
              key={ch}
              className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded"
            >
              {channelLabel(ch)}
            </span>
          ))}
        </div>

        {contact.notes && (
          <p className="text-xs text-slate-500 italic mt-2 line-clamp-2">
            &ldquo;{contact.notes}&rdquo;
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400 flex justify-between items-center mt-3">
        <span>Channel: Verified</span>
        <span>Out-of-band Ready ✓</span>
      </div>
    </div>
  );
}

interface FormFields {
  display_name: string;
  relationship: string;
  numbers_raw: string;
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
      await onSave({
        display_name: fields.display_name.trim(),
        relationship: fields.relationship.trim(),
        verified_numbers: numbers,
        preferred_channels: fields.channels,
        notes: fields.notes.trim() || undefined,
      });
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Failed to save contact.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md">
      <h2 className="text-base font-bold text-slate-900 mb-4">
        {isEdit ? "Edit Trusted Contact" : "Register Trusted Contact"}
      </h2>

      {formError && (
        <div className="mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={fields.display_name}
              onChange={(e) => setFields({ ...fields, display_name: e.target.value })}
              placeholder="e.g. Alex (Son), Mom, Bank Manager"
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Relationship <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={fields.relationship}
              onChange={(e) => setFields({ ...fields, relationship: e.target.value })}
              placeholder="e.g. Son, Mother, Financial Advisor"
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Verified Phone Numbers (comma-separated) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={fields.numbers_raw}
            onChange={(e) => setFields({ ...fields, numbers_raw: e.target.value })}
            placeholder="+1-555-0199, +1-555-0142"
            className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Permitted Communication Channels
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_CHANNELS.map((ch) => {
              const selected = fields.channels.includes(ch);
              return (
                <button
                  type="button"
                  key={ch}
                  onClick={() => toggleChannel(ch)}
                  className={`text-xs px-3 py-1.5 rounded-xl border font-medium transition-all ${
                    selected
                      ? "bg-blue-50 text-blue-700 border-blue-300"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {selected ? "✓ " : "+ "}
                  {channelLabel(ch)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Safeguard Notes / Security Hints (Optional)
          </label>
          <textarea
            rows={2}
            value={fields.notes}
            onChange={(e) => setFields({ ...fields, notes: e.target.value })}
            placeholder="e.g. Always verifies via family safeword before transferring funds."
            className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm disabled:opacity-50"
          >
            {saving ? "Saving…" : isEdit ? "Save Changes" : "Register Contact"}
          </button>
        </div>
      </form>
    </div>
  );
}
