import React, { useState, useMemo } from "react";
import { apiClient } from "../api/client";
import type { ContactCreate } from "../types";

declare global {
  interface Window {
    google?: any;
  }
}

interface ImportContactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (importedCount: number) => void;
}

interface ParsedContactItem {
  id: string;
  displayName: string;
  phoneNumbers: string[];
  relationship: string;
  selected: boolean;
}

const RELATIONSHIP_OPTIONS = [
  "Contact",
  "Family",
  "Close Friend",
  "Colleague",
  "Bank / Financial Institution",
  "Doctor / Healthcare",
  "Government / Official",
  "Other",
];

export const ImportContactsModal: React.FC<ImportContactsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<"google" | "file">("google");
  const [clientId, setClientId] = useState<string>(() => {
    return (
      (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
      localStorage.getItem("trustline_google_client_id") ||
      ""
    );
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Review step state
  const [parsedContacts, setParsedContacts] = useState<ParsedContactItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [batchRelationship, setBatchRelationship] = useState("Contact");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle Google OAuth and People API fetch
  const handleGoogleImport = () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const activeClientId = clientId.trim();
    if (!activeClientId) {
      setErrorMessage("Please enter your Google OAuth 2.0 Web Client ID to proceed.");
      return;
    }

    // Persist client id locally for convenience
    localStorage.setItem("trustline_google_client_id", activeClientId);

    if (!window.google?.accounts?.oauth2) {
      setErrorMessage(
        "Google Identity Services script is still loading or blocked by an adblocker. Please refresh the page and try again."
      );
      return;
    }

    try {
      setLoading(true);
      setStatusMessage("Opening Google authorization popup…");

      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: activeClientId,
        scope: "https://www.googleapis.com/auth/contacts.readonly",
        callback: async (tokenResponse: any) => {
          if (tokenResponse.error) {
            setLoading(false);
            setErrorMessage(
              `Google authorization was not completed: ${tokenResponse.error_description || tokenResponse.error}`
            );
            return;
          }

          try {
            setStatusMessage("Retrieving contacts from Google People API…");
            const response = await fetch(
              "https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers,relations&pageSize=1000",
              {
                headers: {
                  Authorization: `Bearer ${tokenResponse.access_token}`,
                },
              }
            );

            if (!response.ok) {
              const errData = await response.json().catch(() => ({}));
              throw new Error(errData?.error?.message || `Google API returned HTTP ${response.status}`);
            }

            const data = await response.json();
            const connections = data.connections || [];

            const extracted: ParsedContactItem[] = [];
            let counter = 0;

            for (const person of connections) {
              const rawNumbers = (person.phoneNumbers || [])
                .map((p: any) => p.value?.trim())
                .filter(Boolean);

              if (rawNumbers.length === 0) continue;

              const name =
                person.names?.[0]?.displayName?.trim() ||
                person.names?.[0]?.givenName?.trim() ||
                rawNumbers[0];

              extracted.push({
                id: `google-${counter++}`,
                displayName: name,
                phoneNumbers: rawNumbers,
                relationship: "Contact",
                selected: true,
              });
            }

            if (extracted.length === 0) {
              setErrorMessage("No contacts with phone numbers were found in your Google Account.");
              setLoading(false);
              return;
            }

            setParsedContacts(extracted);
            setStatusMessage(null);
          } catch (fetchErr: any) {
            setErrorMessage(`Failed to fetch contacts: ${fetchErr.message}`);
          } finally {
            setLoading(false);
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch (err: any) {
      setLoading(false);
      setErrorMessage(`Failed to initialize Google login: ${err.message}`);
    }
  };

  // Handle CSV and vCard File uploads
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setLoading(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = (event.target?.result as string) || "";
        const extracted: ParsedContactItem[] = [];
        let counter = 0;

        if (file.name.endsWith(".vcf")) {
          // Simple vCard parser
          const vcardCards = text.split("BEGIN:VCARD");
          for (const card of vcardCards) {
            if (!card.includes("END:VCARD")) continue;
            let name = "";
            const phones: string[] = [];

            const lines = card.split(/\r?\n/);
            for (const line of lines) {
              if (line.startsWith("FN:")) {
                name = line.substring(3).trim();
              } else if (line.match(/^TEL[^:]*:(.*)$/)) {
                const match = line.match(/^TEL[^:]*:(.*)$/);
                if (match?.[1]?.trim()) {
                  phones.push(match[1].trim());
                }
              }
            }

            if (phones.length > 0) {
              extracted.push({
                id: `vcf-${counter++}`,
                displayName: name || phones[0],
                phoneNumbers: phones,
                relationship: "Contact",
                selected: true,
              });
            }
          }
        } else {
          // Simple Google CSV parser
          const lines = text.split(/\r?\n/).filter(Boolean);
          if (lines.length > 1) {
            const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim().toLowerCase());
            const nameIdx = headers.findIndex((h) => h === "name" || h === "given name" || h.includes("name"));
            const phoneIdxs: number[] = [];
            headers.forEach((h, idx) => {
              if (h.includes("phone") || h.includes("mobile") || h.includes("cellular")) {
                phoneIdxs.push(idx);
              }
            });

            for (let i = 1; i < lines.length; i++) {
              // CSV comma match respecting quotes
              const row = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(",");
              const clean = row.map((cell) => cell.replace(/^"|"$/g, "").trim());

              const name = nameIdx !== -1 && clean[nameIdx] ? clean[nameIdx] : "";
              const phones: string[] = [];
              for (const pIdx of phoneIdxs) {
                if (clean[pIdx] && !phones.includes(clean[pIdx])) {
                  phones.push(clean[pIdx]);
                }
              }

              if (phones.length > 0) {
                extracted.push({
                  id: `csv-${counter++}`,
                  displayName: name || phones[0],
                  phoneNumbers: phones,
                  relationship: "Contact",
                  selected: true,
                });
              }
            }
          }
        }

        if (extracted.length === 0) {
          setErrorMessage("Could not detect contacts with phone numbers from the uploaded file.");
        } else {
          setParsedContacts(extracted);
        }
      } catch (err: any) {
        setErrorMessage(`Error parsing file: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  // Filtered contacts based on search query
  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return parsedContacts;
    const q = searchQuery.toLowerCase();
    return parsedContacts.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.phoneNumbers.some((num) => num.includes(q))
    );
  }, [parsedContacts, searchQuery]);

  const selectedCount = useMemo(() => {
    return parsedContacts.filter((c) => c.selected).length;
  }, [parsedContacts]);

  const toggleSelectAll = (select: boolean) => {
    setParsedContacts((prev) =>
      prev.map((c) => ({
        ...c,
        selected: select,
      }))
    );
  };

  const toggleContact = (id: string) => {
    setParsedContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, selected: !c.selected } : c))
    );
  };

  const handleApplyBatchRelationship = () => {
    setParsedContacts((prev) =>
      prev.map((c) => (c.selected ? { ...c, relationship: batchRelationship } : c))
    );
  };

  // Submit selected contacts to backend batch endpoint
  const handleFinalImport = async () => {
    const toImport = parsedContacts.filter((c) => c.selected);
    if (toImport.length === 0) {
      setErrorMessage("Please select at least one contact to import.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const payload: ContactCreate[] = toImport.map((c) => ({
      display_name: c.displayName,
      relationship: c.relationship,
      verified_numbers: c.phoneNumbers,
      preferred_channels: ["cellular_call"],
      notes: "Imported from Google Contacts",
    }));

    try {
      const res = await apiClient.batchCreateContacts(payload);
      onSuccess(res.inserted_count);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to batch import contacts.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Import Trusted Contacts
              </h2>
              <p className="text-xs text-slate-500">
                Bulk import from your Google Account or exported file
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <span className="font-bold text-red-500">✕</span>
              <p className="leading-relaxed flex-1">{errorMessage}</p>
            </div>
          )}

          {statusMessage && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-700 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="font-medium">{statusMessage}</p>
            </div>
          )}

          {/* If contacts have been extracted: show preview & selection screen */}
          {parsedContacts.length > 0 ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="text-xs">
                  <span className="font-bold text-slate-800 font-mono text-sm">
                    {selectedCount} of {parsedContacts.length}
                  </span>{" "}
                  <span className="text-slate-500">contacts selected for import</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSelectAll(true)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => toggleSelectAll(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              {/* Batch assign relationship & Search */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-500 font-medium mb-1">
                    Search contacts
                  </label>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or number…"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-1">
                    Default Relationship for Selected
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={batchRelationship}
                      onChange={(e) => setBatchRelationship(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                    >
                      {RELATIONSHIP_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleApplyBatchRelationship}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>

              {/* Contacts preview list */}
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white shadow-2xs">
                {filteredContacts.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-400">
                    No contacts match your search.
                  </p>
                ) : (
                  filteredContacts.map((contact) => (
                    <div
                      key={contact.id}
                      onClick={() => toggleContact(contact.id)}
                      className="p-3 flex items-center justify-between hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={contact.selected}
                          onChange={() => {}} // handled by parent div
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 pointer-events-none"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            {contact.displayName}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            {contact.phoneNumbers.join(", ")}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {contact.relationship}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setParsedContacts([])}
                  className="text-xs text-slate-500 hover:text-slate-800 font-medium"
                >
                  ← Pick a different source
                </button>
                <button
                  type="button"
                  onClick={handleFinalImport}
                  disabled={isSubmitting || selectedCount === 0}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  Import {selectedCount} Contact{selectedCount === 1 ? "" : "s"}
                </button>
              </div>
            </div>
          ) : (
            /* Source Selection Tabs */
            <div className="space-y-5">
              <div className="flex border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab("google")}
                  className={`pb-3 text-xs font-bold border-b-2 transition-colors mr-6 ${
                    activeTab === "google"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Google Account (Direct Sync)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("file")}
                  className={`pb-3 text-xs font-bold border-b-2 transition-colors ${
                    activeTab === "file"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  CSV / vCard (.vcf) Upload
                </button>
              </div>

              {activeTab === "google" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Google OAuth 2.0 Web Client ID
                    </label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="e.g. 123456789-abcdef.apps.googleusercontent.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      From your Google Cloud Console Credentials tab. Saved locally for future imports.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">How it works:</p>
                    <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
                      <li>Clicking below opens Google&apos;s official consent popup.</li>
                      <li>Requests read-only contacts permission (<code className="text-[10px] bg-slate-200/70 px-1 py-0.5 rounded">contacts.readonly</code>).</li>
                      <li>Extracts names and phone numbers, allowing you to preview and pick before saving.</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleImport}
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs shadow-xs transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50"
                  >
                    {/* Google G logo */}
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
                    <span>Connect Google Account &amp; Import</span>
                  </button>
                </div>
              ) : (
                /* CSV / vCard File upload */
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-blue-400 transition-colors">
                    <svg className="w-8 h-8 text-slate-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <p className="text-xs font-semibold text-slate-700">
                      Upload Google Contacts Export
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Export from contacts.google.com as Google CSV or vCard (.vcf)
                    </p>
                    <label className="mt-4 inline-block px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs cursor-pointer shadow-xs transition-colors">
                      <span>Choose File</span>
                      <input
                        type="file"
                        accept=".csv,.vcf"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
