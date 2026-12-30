import { useState } from "react";
import { CalendarClock, Plus, Search } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { MEETING_TEMPLATES } from "../data/frameworksAndRegs";
import type { AttachedFile, MeetingMinute, MeetingSearchResult } from "../types/cns";
import { AttachmentList } from "./shared/AttachmentList";
import { HelpTip } from "./shared/HelpTip";

interface MeetingMinutesViewProps {
  minutes: MeetingMinute[];
  attachments: AttachedFile[];
  onUpsertMinute: (m: MeetingMinute) => Promise<void>;
  onSearchBm25: (query: string) => Promise<MeetingSearchResult[]>;
  onAttachFile: (targetType: string, targetId: string, sourcePath: string) => Promise<void>;
}

export function MeetingMinutesView({
  minutes,
  attachments,
  onUpsertMinute,
  onSearchBm25,
  onAttachFile,
}: MeetingMinutesViewProps) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MeetingSearchResult[] | null>(null);

  const [tplType, setTplType] = useState<string>(MEETING_TEMPLATES[0].type);
  const [title, setTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState(
    new Date().toISOString().slice(0, 16),
  );
  const [attendees, setAttendees] = useState("");
  const [linkedAssets, setLinkedAssets] = useState("");
  const [agenda, setAgenda] = useState<string>(MEETING_TEMPLATES[0].agendaDefault);
  const [discussion, setDiscussion] = useState("");
  const [decisions, setDecisions] = useState("");
  const [actions, setActions] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    setSearchResults(await onSearchBm25(query.trim()));
  };

  const handleTemplateChange = (nextType: string) => {
    setTplType(nextType);
    const tpl = MEETING_TEMPLATES.find((t) => t.type === nextType);
    if (tpl) setAgenda(tpl.agendaDefault);
  };

  const addMinute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    await onUpsertMinute({
      id: uuidv4(),
      templateType: tplType,
      title: title.trim(),
      meetingDate,
      attendees: attendees.trim(),
      linkedAssetIds: linkedAssets.trim(),
      agenda: agenda.trim(),
      discussionNotes: discussion.trim(),
      decisionsSummary: decisions.trim(),
      actionsSummary: actions.trim(),
      createdBy: "CNS Governance",
      createdAt: now,
      updatedAt: now,
    });
    setTitle("");
    setAttendees("");
    setLinkedAssets("");
    setDiscussion("");
    setDecisions("");
    setActions("");
    setSearchResults(null);
  };

  const displayList: Array<{ minute: MeetingMinute; score?: number }> =
    searchResults !== null
      ? searchResults
      : minutes.map((m) => ({ minute: m }));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* BM25 Search Bar */}
      <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-amber-600" />
            Templated Meeting Minutes & Okapi BM25 Search ({minutes.length})
          </h2>
          <HelpTip
            align="right"
            text="Timestamped, templated governance minutes indexed by Okapi BM25 ranking across title, attendees, agenda, discussion, decisions, and actions."
          />
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 text-xs">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search meeting minutes with Okapi BM25 (e.g. VxWorks timing ORB)..."
              className="w-full pl-8 pr-3 py-2 rounded-md border border-stone-300"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-stone-900 text-white font-medium hover:bg-stone-800"
          >
            Search BM25
          </button>
          {searchResults !== null && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSearchResults(null);
              }}
              className="px-3 py-2 rounded-md border border-stone-300 text-stone-700 hover:bg-stone-50"
            >
              Clear
            </button>
          )}
        </form>

        <div className="space-y-3 pt-1">
          {displayList.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-4">
              No matching meeting minutes found.
            </p>
          ) : (
            displayList.map(({ minute: m, score }) => (
              <div
                key={m.id}
                className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                        {m.templateType}
                      </span>
                      <span className="font-mono text-[10px] text-stone-500">
                        {m.meetingDate.replace("T", " ")}
                      </span>
                      {score !== undefined && score > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-semibold">
                          BM25: {score.toFixed(2)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-stone-900">{m.title}</h3>
                  </div>
                  {m.linkedAssetIds && (
                    <span className="font-mono text-[10px] text-stone-600 bg-white px-2 py-0.5 rounded border border-stone-200">
                      Assets: {m.linkedAssetIds}
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-stone-600">
                  <strong>Attendees:</strong> {m.attendees || "—"}
                </div>
                {m.agenda && (
                  <div className="text-[11px] text-stone-700 whitespace-pre-wrap">
                    <strong>Agenda:</strong> {m.agenda}
                  </div>
                )}
                {m.discussionNotes && (
                  <p className="text-stone-800 whitespace-pre-wrap">
                    <strong>Discussion:</strong> {m.discussionNotes}
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded bg-emerald-50/70 border border-emerald-200 text-emerald-950">
                    <strong>Decisions Noted:</strong> {m.decisionsSummary || "—"}
                  </div>
                  <div className="p-2 rounded bg-white border border-stone-200 text-stone-800">
                    <strong>Actions Assigned:</strong> {m.actionsSummary || "—"}
                  </div>
                </div>

                <AttachmentList
                  targetType="minute"
                  targetId={m.id}
                  attachments={attachments}
                  onAttachFile={onAttachFile}
                />
              </div>
            ))
          )}
        </div>
      </section>

      {/* New Templated Meeting Minute Form */}
      <form
        onSubmit={addMinute}
        className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 text-xs"
      >
        <h3 className="font-bold text-stone-900">Record New Templated Meeting Minutes</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <select
            value={tplType}
            onChange={(e) => handleTemplateChange(e.target.value)}
            className="px-2.5 py-2 rounded border border-stone-300 bg-white font-medium"
          >
            {MEETING_TEMPLATES.map((t) => (
              <option key={t.type} value={t.type}>
                {t.type}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting title..."
            className="px-2.5 py-2 rounded border border-stone-300"
          />
          <input
            type="datetime-local"
            value={meetingDate}
            onChange={(e) => setMeetingDate(e.target.value)}
            className="px-2.5 py-2 rounded border border-stone-300"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            placeholder="Attendees & roles..."
            className="px-2.5 py-2 rounded border border-stone-300"
          />
          <input
            type="text"
            value={linkedAssets}
            onChange={(e) => setLinkedAssets(e.target.value)}
            placeholder="Linked asset codes (e.g. SUR-PSR-01, INF-RTOS-01)"
            className="px-2.5 py-2 rounded border border-stone-300"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <textarea
            rows={3}
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
            placeholder="Templated agenda..."
            className="px-2.5 py-2 rounded border border-stone-300"
          />
          <textarea
            rows={3}
            value={discussion}
            onChange={(e) => setDiscussion(e.target.value)}
            placeholder="Key discussion & evidence reviewed..."
            className="px-2.5 py-2 rounded border border-stone-300"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={decisions}
            onChange={(e) => setDecisions(e.target.value)}
            placeholder="Decisions noted..."
            className="px-2.5 py-2 rounded border border-stone-300"
          />
          <input
            type="text"
            value={actions}
            onChange={(e) => setActions(e.target.value)}
            placeholder="Actions assigned..."
            className="px-2.5 py-2 rounded border border-stone-300"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Save Timestamped Minutes
          </button>
        </div>
      </form>
    </div>
  );
}
