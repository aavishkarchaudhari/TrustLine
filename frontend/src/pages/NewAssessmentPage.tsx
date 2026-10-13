import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { ConsentCheckbox } from "../components/ConsentCheckbox";
import { apiClient } from "../api/client";
import {
  useCreateAssessment,
  useCreateAssessmentAudio,
} from "../api/assessments";
import type { Channel, ContactResponse } from "../types";

type AssessmentMode = "transcript" | "audio";

const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024;
const fieldClassName =
  "mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#1976D2] focus:outline-none focus:ring-4 focus:ring-blue-100";

export default function NewAssessmentPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [mode, setMode] = useState<AssessmentMode>("transcript");
  const [transcript, setTranscript] = useState("");
  const [reportedNumber, setReportedNumber] = useState("");
  const [claimedIdentity, setClaimedIdentity] = useState("");
  const [channel, setChannel] = useState<Channel>("cellular_call");
  const [callTimestamp, setCallTimestamp] = useState("");
  const [consentToStore, setConsentToStore] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const createAssessmentMutation = useCreateAssessment();
  const createAudioMutation = useCreateAssessmentAudio();
  const isSubmitting = createAssessmentMutation.isPending || createAudioMutation.isPending;

  useEffect(() => {
    apiClient.listContacts().then(setContacts).catch(() => undefined);
  }, []);

  const handleContactSelect = (contactName: string) => {
    setClaimedIdentity(contactName);
    const matched = contacts.find((contact) => contact.display_name === contactName);
    if (!reportedNumber && matched?.verified_numbers?.[0]) {
      setReportedNumber(matched.verified_numbers[0]);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_AUDIO_SIZE_BYTES) {
      setAudioFile(null);
      setFormError("Choose an audio file smaller than 25 MB.");
      return;
    }
    setFormError(null);
    setAudioFile(file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    try {
      if (mode === "transcript") {
        if (!transcript.trim()) {
          setFormError("Enter or paste the interaction transcript to continue.");
          return;
        }
        const result = await createAssessmentMutation.mutateAsync({
          transcript: transcript.trim(),
          reported_caller_number: reportedNumber.trim(),
          claimed_identity: claimedIdentity.trim(),
          channel,
          call_timestamp: callTimestamp ? new Date(callTimestamp).toISOString() : undefined,
          consent_to_store_transcript: consentToStore,
          metadata_source: "user_entered",
        });
        navigate(`/assessments/${result.assessment_id}`);
        return;
      }

      if (!audioFile) {
        setFormError("Choose an audio recording before starting analysis.");
        return;
      }

      const formData = new FormData();
      formData.append("file", audioFile);
      if (reportedNumber) formData.append("reported_caller_number", reportedNumber.trim());
      if (claimedIdentity) formData.append("claimed_identity", claimedIdentity.trim());
      formData.append("channel", channel);
      if (callTimestamp) formData.append("call_timestamp", new Date(callTimestamp).toISOString());
      formData.append("metadata_source", "audio_upload");
      formData.append("consent_to_store_transcript", String(consentToStore));
      const result = await createAudioMutation.mutateAsync(formData);
      navigate(`/assessments/${result.assessment_id}`);
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : "We could not analyze this interaction.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#102A43]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="border-b border-[#D9E2EC] pb-7">
          <p className="text-sm font-semibold text-[#1976D2]">New assessment</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#102A43] sm:text-4xl">Assess an interaction</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#486581]">Provide a transcript or recording. We’ll surface risk indicators and the safest next step.</p>
        </div>

        {formError && <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"><AlertIcon /><div><p className="font-semibold">Unable to continue</p><p className="mt-0.5 leading-6">{formError}</p></div></div>}

        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          <section aria-labelledby="content-heading" className="rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm sm:p-7">
            <SectionHeading number="01" id="content-heading" title="Interaction evidence" description="A transcript is usually the fastest option." />
            <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Evidence format">
              <ModeCard active={mode === "transcript"} title="Transcript or notes" description="Paste what was said during the interaction." onClick={() => setMode("transcript")} />
              <ModeCard active={mode === "audio"} title="Audio recording" description="Upload a recording for speech and voice analysis." onClick={() => setMode("audio")} />
            </div>
            {mode === "transcript" ? <TranscriptInput transcript={transcript} setTranscript={setTranscript} /> : <AudioInput audioFile={audioFile} handleFileChange={handleFileChange} removeFile={() => setAudioFile(null)} />}
          </section>

          <section aria-labelledby="details-heading" className="rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm sm:p-7">
            <SectionHeading number="02" id="details-heading" title="Context and privacy" description="Add only the details you know. They help identify inconsistencies." />
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Reported caller ID or number" htmlFor="reported-number"><input id="reported-number" value={reportedNumber} onChange={(event) => setReportedNumber(event.target.value)} placeholder="Number or Unknown" className={`${fieldClassName} font-mono`} /></Field>
              <Field label="Claimed identity or organization" htmlFor="claimed-identity"><input id="claimed-identity" value={claimedIdentity} onChange={(event) => setClaimedIdentity(event.target.value)} placeholder="Name, relationship, or organization" className={fieldClassName} />{contacts.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs font-medium text-[#627D98]">Trusted contacts</span>{contacts.slice(0, 3).map((contact) => <button key={contact.contact_id} type="button" onClick={() => handleContactSelect(contact.display_name)} className="min-h-9 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-[#334E68] hover:border-[#B8C7D9] hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1976D2]">{contact.display_name}</button>)}</div>}</Field>
              <Field label="Interaction channel" htmlFor="channel"><select id="channel" value={channel} onChange={(event) => setChannel(event.target.value as Channel)} className={fieldClassName}><option value="cellular_call">Cellular voice call</option><option value="whatsapp">WhatsApp voice or audio</option><option value="telegram">Telegram audio</option><option value="sms">SMS text message</option><option value="video_call">Video call</option><option value="email">Email follow-up</option><option value="unknown">Unknown channel</option></select></Field>
              <Field label="Date and time" htmlFor="call-timestamp" hint="Optional; helps identify unusual timing."><input id="call-timestamp" type="datetime-local" value={callTimestamp} onChange={(event) => setCallTimestamp(event.target.value)} className={fieldClassName} /></Field>
            </div>
            <div className="mt-6 border-t border-[#D9E2EC] pt-6">
              <h3 id="privacy-heading" className="text-sm font-semibold text-[#243B53]">Transcript storage</h3>
              <p className="mt-1 text-sm text-[#627D98]">Choose whether this transcript appears in your assessment history.</p>
              <div className="mt-4"><ConsentCheckbox checked={consentToStore} onChange={setConsentToStore} /></div>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-sm leading-6 text-[#627D98]">TrustLine provides risk indicators to support your decision. Always verify independently before sending money or sharing a code.</p>
            <div className="flex flex-col gap-3 sm:flex-row"><button type="button" onClick={() => navigate("/dashboard")} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-[#486581] hover:bg-slate-100 hover:text-[#102A43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1976D2]">Cancel</button><button type="submit" disabled={isSubmitting} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#1976D2] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#125AA0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1976D2] disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? <><Spinner /><span>Analyzing interaction…</span></> : <><ShieldIcon /><span>Analyze interaction</span></>}</button></div>
          </div>
        </form>
      </main>
    </div>
  );
}

function TranscriptInput({ transcript, setTranscript }: { transcript: string; setTranscript: (value: string) => void }) { return <div className="mt-6"><label htmlFor="transcript" className="text-sm font-semibold text-[#243B53]">What did the caller say? <span className="text-[#B42318]">*</span></label><p id="transcript-help" className="mt-1 text-sm text-[#627D98]">Include requests for money, passcodes, secrecy, or deadlines where possible.</p><textarea id="transcript" required rows={8} value={transcript} onChange={(event) => setTranscript(event.target.value)} aria-describedby="transcript-help transcript-count" placeholder="Paste the voicemail transcript, caller dialogue, or your notes here…" className={`${fieldClassName} mt-3 min-h-44 resize-y font-mono text-[13px] leading-6`} /><p id="transcript-count" className="mt-2 text-right text-xs tabular-nums text-[#829AB1]">{transcript.length.toLocaleString()} characters</p></div>; }
function AudioInput({ audioFile, handleFileChange, removeFile }: { audioFile: File | null; handleFileChange: (file: File | undefined) => void; removeFile: () => void }) { return <div className="mt-6"><label htmlFor="audio-upload-input" className="block text-sm font-semibold text-[#243B53]">Audio recording <span className="text-[#B42318]">*</span></label><p className="mt-1 text-sm text-[#627D98]">MP3, WAV, M4A, OGG, FLAC, AAC, or WebM. Maximum file size: 25 MB.</p><div className="mt-3 rounded-xl border border-dashed border-[#B8C7D9] bg-[#F8FBFE] p-6 sm:p-8"><input id="audio-upload-input" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac,.webm" className="sr-only" onChange={(event) => handleFileChange(event.target.files?.[0])} />{audioFile ? <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#1976D2]"><AudioIcon /></div><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#243B53]">{audioFile.name}</p><p className="mt-0.5 text-sm text-[#627D98]">{(audioFile.size / 1024 / 1024).toFixed(2)} MB ready for analysis</p></div></div><button type="button" onClick={removeFile} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-[#B42318] hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1976D2]">Remove file</button></div> : <div className="text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#1976D2]"><UploadIcon /></div><label htmlFor="audio-upload-input" className="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#B8C7D9] bg-white px-4 py-2 text-sm font-semibold text-[#125AA0] shadow-sm hover:bg-blue-50 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1976D2]">Choose audio file</label></div>}</div><div className="mt-4 flex gap-3 rounded-xl border border-blue-100 bg-[#EAF4FE] p-4 text-sm leading-6 text-[#234E72]"><InfoIcon /><p><span className="font-semibold">Privacy by default.</span> Audio is analyzed for this assessment and is not retained as a raw file.</p></div></div>; }
function SectionHeading({ number, id, title, description }: { number: string; id: string; title: string; description: string }) { return <div className="flex gap-4"><span className="pt-0.5 font-mono text-xs font-semibold tracking-wider text-[#1976D2]">{number}</span><div><h2 id={id} className="text-lg font-bold tracking-[-0.01em] text-[#102A43]">{title}</h2><p className="mt-1 text-sm leading-6 text-[#627D98]">{description}</p></div></div>; }
function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) { return <div><label htmlFor={htmlFor} className="text-sm font-semibold text-[#243B53]">{label}</label>{hint && <p className="mt-1 text-sm text-[#627D98]">{hint}</p>}{children}</div>; }
function ModeCard({ active, title, description, onClick }: { active: boolean; title: string; description: string; onClick: () => void }) { return <button type="button" role="radio" aria-checked={active} onClick={onClick} className={`min-h-24 rounded-lg border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1976D2] ${active ? "border-[#1976D2] bg-[#EAF4FE] ring-1 ring-[#1976D2]" : "border-slate-200 bg-white hover:border-[#B8C7D9] hover:bg-slate-50"}`}><span className="flex items-start gap-3"><span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${active ? "border-[#1976D2]" : "border-slate-400"}`}>{active && <span className="h-2 w-2 rounded-full bg-[#1976D2]" />}</span><span><span className="block text-sm font-semibold text-[#243B53]">{title}</span><span className="mt-1 block text-sm leading-5 text-[#627D98]">{description}</span></span></span></button>; }
function AlertIcon() { return <svg aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M12 3a9 9 0 100 18 9 9 0 000-18z" /></svg>; }
function InfoIcon() { return <svg aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#1976D2]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>; }
function UploadIcon() { return <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 16V4m0 0L8 8m4-4l4 4M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5" /></svg>; }
function AudioIcon() { return <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 18V5l10-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm10-2a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function ShieldIcon() { return <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.6-4A12 12 0 0112 3a12 12 0 01-8.6 3A12 12 0 003 9c0 5.6 3.8 10.3 9 11.6C17.2 19.3 21 14.6 21 9c0-1-.1-2-.4-3z" /></svg>; }
function Spinner() { return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />; }
