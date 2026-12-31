import { useCallback, useEffect, useState } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { AlertTriangle, ClipboardCheck, Download, FolderPlus, HelpCircle, Loader2, Settings, Sparkles, Upload, X } from "lucide-react";
import { api } from "./services/api";
import { LeftRail } from "./components/LeftRail";
import { DashboardView } from "./components/DashboardView";
import { PortfolioView } from "./components/PortfolioView";
import { DependencyRisk3dView } from "./components/DependencyRisk3dView";
import { EvidenceView } from "./components/EvidenceView";
import { AssessmentsView } from "./components/AssessmentsView";
import { ConsiderationsView } from "./components/ConsiderationsView";
import { ResolutionDecisionsView } from "./components/ResolutionDecisionsView";
import { ActionsView } from "./components/ActionsView";
import { MeetingMinutesView } from "./components/MeetingMinutesView";
import { ReportsView } from "./components/ReportsView";
import { LibraryView } from "./components/LibraryView";
import { AdminAuditView } from "./components/AdminAuditView";
import { AiAssistantDrawer } from "./components/AiAssistantDrawer";
import { BlankPortfolioWizardModal } from "./components/BlankPortfolioWizardModal";
import { GuideModal } from "./components/GuideModal";
import { ReviewSignOffModal } from "./components/ReviewSignOffModal";
import { SettingsModal } from "./components/SettingsModal";
import type {
  AiMode,
  AppSettings,
  BlankPortfolioWizardPayload,
  NavSection,
  PortfolioRegistry,
  WorkspaceBundle,
} from "./types/cns";

export function App() {
  const [bundle, setBundle] = useState<WorkspaceBundle | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [portfolioRegistry, setPortfolioRegistry] = useState<PortfolioRegistry | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>("dashboard");
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const loadAll = useCallback(async () => {
    const [b, s, reg] = await Promise.all([
      api.getWorkspaceBundle(),
      api.getSettings(),
      api.listPortfolios(),
    ]);
    setBundle(b);
    setSettings(s);
    setPortfolioRegistry(reg);
  }, []);

  useEffect(() => {
    loadAll().catch(console.error);
  }, [loadAll]);

  const runMutation = async (fn: () => Promise<WorkspaceBundle>) => {
    setActionError(null);
    try {
      setBundle(await fn());
    } catch (err) {
      setActionError(String(err));
    }
  };

  const handleSwitchPortfolio = async (portfolioId: string) => {
    setActionError(null);
    try {
      const [b, reg] = await Promise.all([
        api.switchPortfolio(portfolioId),
        api.listPortfolios(),
      ]);
      setBundle(b);
      setPortfolioRegistry(reg);
    } catch (err) {
      setActionError(String(err));
    }
  };

  const handleCreateBlankPortfolio = async (payload: BlankPortfolioWizardPayload) => {
    setActionError(null);
    const b = await api.createBlankPortfolio(payload);
    const reg = await api.listPortfolios();
    setBundle(b);
    setPortfolioRegistry(reg);
    setActiveNav("dashboard");
  };

  const handleLoadSample = async () => {
    setBusy(true);
    setActionError(null);
    try {
      setBundle(await api.loadSampleCnsData());
    } catch (err) {
      setActionError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = async () => {
    const dest = await save({
      defaultPath: "cns_portfolio_dataset.json",
      filters: [{ name: "JSON Dataset", extensions: ["json"] }],
    });
    if (!dest) return;
    await api.exportDatasetJson(dest);
    setBundle(await api.getWorkspaceBundle());
  };

  const handleImportJson = async () => {
    const src = await open({
      multiple: false,
      filters: [{ name: "JSON Dataset", extensions: ["json"] }],
    });
    if (typeof src === "string" && src) {
      await runMutation(() => api.importDatasetJson(src));
    }
  };

  const handleRunAi = async (mode: AiMode, targetAssetId: string | null) => {
    setAiBusy(true);
    setAiError(null);
    try {
      setBundle(await api.runCnsAiChallenge(mode, targetAssetId));
    } catch (err) {
      setAiError(String(err));
    } finally {
      setAiBusy(false);
    }
  };

  const handleExportReport = async (title: string, content: string) => {
    const safe = title.replace(/[^a-z0-9-_ ]/gi, "_");
    const dest = await save({
      defaultPath: `${safe}.md`,
      filters: [{ name: "Markdown", extensions: ["md"] }],
    });
    if (!dest) return;
    await api.exportReportFile(dest, title, content);
    setBundle(await api.getWorkspaceBundle());
  };

  if (!bundle) {
    return (
      <div className="h-screen flex items-center justify-center bg-stone-50 text-xs text-stone-500">
        <Loader2 className="w-4 h-4 animate-spin mr-2 text-amber-600" /> Loading CNS Lifecycle
        Assurance…
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-stone-50 overflow-hidden">
      <header className="h-12 shrink-0 px-4 bg-white border-b border-stone-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-stone-900 text-amber-400 flex items-center justify-center font-bold text-[10px]">
            R.ai
          </div>
          <div>
            <span className="text-sm font-bold text-stone-900">
              CNS Lifecycle Assurance
            </span>
            <span className="ml-2 text-[11px] text-stone-500 hidden md:inline">
              Obsolescence Management & Governance
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {portfolioRegistry && (
            <div className="inline-flex items-center gap-1">
              <select
                value={portfolioRegistry.activePortfolioId}
                onChange={(e) => handleSwitchPortfolio(e.target.value)}
                className="px-2.5 py-1 rounded-md border border-stone-300 bg-stone-50 text-[11px] font-semibold text-stone-800 max-w-[180px]"
                title="Switch active CNS portfolio"
              >
                {portfolioRegistry.portfolios.map((p) => (
                  <option key={p.id} value={p.id}>
                    Portfolio: {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-300 bg-white text-stone-800 text-[11px] font-medium hover:bg-stone-100"
                title="Start a new blank portfolio using the setup wizard"
              >
                <FolderPlus className="w-3.5 h-3.5 text-amber-600" /> New Blank
              </button>
            </div>
          )}
          {settings && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 text-[11px] font-medium text-stone-700 hover:bg-stone-200"
              title="Click to switch active RBAC role"
            >
              Role: {settings.activeRole}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-200 bg-white text-stone-700 text-[11px] font-medium hover:bg-stone-100"
            title="Export current CNS dataset as JSON"
          >
            <Download className="w-3 h-3" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handleImportJson}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-200 bg-white text-stone-700 text-[11px] font-medium hover:bg-stone-100"
            title="Import CNS dataset from JSON"
          >
            <Upload className="w-3 h-3" /> Import JSON
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium hover:bg-amber-100 disabled:opacity-50"
            title="Load (or reset to) the full Syldavia coastal ANSP sample portfolio"
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            )}
            Load Syldavia Sample
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-100"
            title="Systematic Obsolescence Management Process & Best-Practice Guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-600" /> Process Guide
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="p-1.5 rounded-md border border-stone-200 bg-white text-stone-600 hover:bg-stone-100"
            title="Settings, Role & Backups"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {actionError && (
        <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-rose-900 text-xs flex items-center justify-between">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 flex min-h-0">
        <LeftRail active={activeNav} bundle={bundle} onSelect={setActiveNav} />

        <main className="flex-1 overflow-y-auto">
          {activeNav === "dashboard" && (
            <DashboardView bundle={bundle} onNavigate={setActiveNav} />
          )}
          {activeNav === "portfolio" && (
            <PortfolioView
              cnsDomains={bundle.cnsDomains}
              locations={bundle.locations}
              equipmentTypes={bundle.equipmentTypes}
              assets={bundle.assets}
              orphanQueue={bundle.orphanReviewQueue}
              dependencies={bundle.dependencies}
              attachments={bundle.attachments}
              onUpsertDomain={(d) => runMutation(() => api.upsertCnsDomain(d))}
              onDeleteDomain={(id) => runMutation(() => api.deleteCnsDomain(id))}
              onUpsertLocation={(l) => runMutation(() => api.upsertCnsLocation(l))}
              onDeleteLocation={(id) => runMutation(() => api.deleteCnsLocation(id))}
              onUpsertEquipmentType={(eq) => runMutation(() => api.upsertEquipmentType(eq))}
              onDeleteEquipmentType={(id) => runMutation(() => api.deleteEquipmentType(id))}
              onUpsertAsset={(a) => runMutation(() => api.upsertAsset(a))}
              onDeleteAsset={(id) => runMutation(() => api.deleteAsset(id))}
              onResolveOrphan={(id) => runMutation(() => api.resolveOrphanReview(id))}
              onUpsertDependency={(d) => runMutation(() => api.upsertDependency(d))}
              onAttachFile={(t, id, p) =>
                runMutation(() => api.attachOriginalFile(t, id, p))
              }
            />
          )}
          {activeNav === "graph3d" && (
            <DependencyRisk3dView
              cnsDomains={bundle.cnsDomains}
              assets={bundle.assets}
              locations={bundle.locations}
              dependencies={bundle.dependencies}
              assessments={bundle.assessments}
            />
          )}
          {activeNav === "evidence" && (
            <EvidenceView
              assets={bundle.assets}
              evidence={bundle.evidence}
              claims={bundle.claims}
              attachments={bundle.attachments}
              onUpsertEvidence={(e) => runMutation(() => api.upsertEvidence(e))}
              onUpsertClaim={(c) => runMutation(() => api.upsertClaim(c))}
              onAttachFile={(t, id, p) =>
                runMutation(() => api.attachOriginalFile(t, id, p))
              }
            />
          )}
          {activeNav === "assessments" && (
            <AssessmentsView
              equipmentTypes={bundle.equipmentTypes}
              assets={bundle.assets}
              assessments={bundle.assessments}
              scoringConfig={bundle.scoringConfig}
              onUpsertAssessment={(a) => runMutation(() => api.upsertAssessment(a))}
              onCreateNewVersion={(id) =>
                runMutation(() => api.createNewAssessmentVersion(id))
              }
            />
          )}
          {activeNav === "considerations" && (
            <ConsiderationsView
              equipmentTypes={bundle.equipmentTypes}
              assets={bundle.assets}
              considerations={bundle.considerations}
              onUpsertConsideration={(c) =>
                runMutation(() => api.upsertConsideration(c))
              }
            />
          )}
          {activeNav === "resolution" && (
            <ResolutionDecisionsView
              equipmentTypes={bundle.equipmentTypes}
              assets={bundle.assets}
              options={bundle.resolutionOptions}
              criteria={bundle.evaluationCriteria}
              decisions={bundle.decisions}
              attachments={bundle.attachments}
              onUpsertOption={(o) =>
                runMutation(() => api.upsertResolutionOption(o))
              }
              onUpsertDecision={(d) => runMutation(() => api.upsertDecision(d))}
              onSignDecision={(id, by, st) =>
                runMutation(() => api.signDecision(id, by, st))
              }
              onApproveFunding={(id, by) =>
                runMutation(() => api.approveDecisionFunding(id, by))
              }
              onAttachFile={(t, id, p) =>
                runMutation(() => api.attachOriginalFile(t, id, p))
              }
            />
          )}
          {activeNav === "actions" && (
            <ActionsView
              equipmentTypes={bundle.equipmentTypes}
              assets={bundle.assets}
              actions={bundle.actions}
              onUpsertAction={(a) => runMutation(() => api.upsertAction(a))}
            />
          )}
          {activeNav === "minutes" && (
            <MeetingMinutesView
              minutes={bundle.meetingMinutes}
              attachments={bundle.attachments}
              onUpsertMinute={(m) => runMutation(() => api.upsertMeetingMinute(m))}
              onSearchBm25={(q) => api.searchMeetingMinutesBm25(q)}
              onAttachFile={(t, id, p) =>
                runMutation(() => api.attachOriginalFile(t, id, p))
              }
            />
          )}
          {activeNav === "reports" && (
            <ReportsView bundle={bundle} onExportReport={handleExportReport} />
          )}
          {activeNav === "library" && (
            <LibraryView
              assets={bundle.assets}
              methodologies={bundle.methodologies}
              regSources={bundle.regSources}
              regUpdateQueue={bundle.regUpdateQueue}
              regApplicability={bundle.regApplicability}
              onQueueRegUpdate={(id, chg, ref) =>
                runMutation(() => api.queueRegUpdate(id, chg, ref))
              }
              onResolveRegUpdate={(id, st) =>
                runMutation(() => api.resolveRegUpdate(id, st))
              }
              onUpsertRegApp={(r) =>
                runMutation(() => api.upsertRegApplicability(r))
              }
              ompPolicy={bundle.ompPolicy}
              onSaveOmpPolicy={(p) =>
                runMutation(() => api.saveOmpPolicy(p))
              }
            />
          )}
          {activeNav === "admin" && (
            <AdminAuditView
              auditEvents={bundle.auditEvents}
              activeRole={settings?.activeRole ?? "CNS engineer"}
              scoringConfig={bundle.scoringConfig}
              onSaveScoringConfig={(cfg) =>
                runMutation(() => api.saveScoringConfig(cfg))
              }
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onNewBlankDataset={() => runMutation(() => api.clearWorkspaceDataset())}
              onLoadSyldaviaSample={handleLoadSample}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}
        </main>

        <AiAssistantDrawer
          assets={bundle.assets}
          observations={bundle.aiObservations}
          busy={aiBusy}
          lastError={aiError}
          onRunChallenge={handleRunAi}
          onUpdateDisposition={(id, disp, rat) =>
            runMutation(() => api.updateAiDisposition(id, disp, rat))
          }
          onDeleteObservation={(id) =>
            runMutation(() => api.deleteAiObservation(id))
          }
          onClearObservations={() =>
            runMutation(() => api.clearAiObservations())
          }
        />
      </div>

      {bundle.triggeredReviews.filter((r) => r.status === "Pending").length > 0 && (
        <footer className="bg-amber-950 text-amber-50 border-t border-amber-800 px-4 py-2 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>
                {bundle.triggeredReviews.filter((r) => r.status === "Pending").length} Triggered
                Review{bundle.triggeredReviews.filter((r) => r.status === "Pending").length === 1 ? "" : "s"} Required:
              </strong>{" "}
              {bundle.triggeredReviews
                .filter((r) => r.status === "Pending")
                .slice(0, 2)
                .map((r) => `${r.targetLabel} (${r.reviewType})`)
                .join(" · ")}
              {bundle.triggeredReviews.filter((r) => r.status === "Pending").length > 2
                ? ` (+${bundle.triggeredReviews.filter((r) => r.status === "Pending").length - 2} more)`
                : ""}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReviewModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500 text-stone-950 font-semibold hover:bg-amber-400 shrink-0"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Review & Sign Off
          </button>
        </footer>
      )}

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <BlankPortfolioWizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreate={handleCreateBlankPortfolio}
      />
      <ReviewSignOffModal
        open={reviewModalOpen}
        reviews={bundle.triggeredReviews}
        defaultReviewer={settings?.activeRole ?? "CNS engineer"}
        onCompleteReview={(id, reviewedBy, reviewNotes) =>
          runMutation(() => api.completeTriggeredReview(id, reviewedBy, reviewNotes))
        }
        onTriggerManualOmp={() =>
          runMutation(() =>
            api.triggerManualReview(
              "Manual Periodic OMP Review triggered by user",
              "Periodic OMP Review",
              "omp",
              "OMP-GLOBAL",
              "Obsolescence Management Plan"
            )
          )
        }
        onClose={() => setReviewModalOpen(false)}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={(s) => setSettings(s)}
      />
    </div>
  );
}
