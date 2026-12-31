use crate::models::{
    ActionAssetDeployment, AiObservation, AppSettings, AssetDependency, AttachedFile, AuditEvent,
    CnsAsset, CnsDomainDef, CnsLocation, ConsiderationItem, EquipmentType, EvaluationCriterion,
    EvidenceClaim,
    EvidenceRecord, GovernanceDecision, InterventionAction, MeetingMinute, MeetingSearchResult,
    MethodologyVersion, ObsolescenceAssessment, OmpPolicy, OrphanReviewItem, RegUpdateQueueItem,
    RegulatoryApplicability, RegulatorySource, ResolutionOption, ScoringConfig, TriggeredReview,
    WorkspaceBundle,
};
use chrono::Utc;
use rusqlite::{params, Connection};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use uuid::Uuid;

pub struct Database {
    pub conn: Connection,
    pub db_path: PathBuf,
    pub backup_dir: PathBuf,
    pub files_dir: PathBuf,
}

impl Database {
    pub fn new(db_path: &Path) -> Result<Self, String> {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let conn = Connection::open(db_path).map_err(|e| e.to_string())?;
        let base_dir = db_path.parent().unwrap_or_else(|| Path::new("."));
        let backup_dir = base_dir.join("backups");
        let files_dir = base_dir.join("evidence_files");
        std::fs::create_dir_all(&files_dir).map_err(|e| e.to_string())?;

        let db = Self {
            conn,
            db_path: db_path.to_path_buf(),
            backup_dir,
            files_dir,
        };
        db.init_schema()?;
        db.seed_reference_library()?;
        Ok(db)
    }

    fn init_schema(&self) -> Result<(), String> {
        self.conn
            .execute_batch(
                "
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS cns_domains (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                parent_group TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS cns_locations (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                location_type TEXT NOT NULL,
                region TEXT NOT NULL DEFAULT '',
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS assets (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                hierarchy_level TEXT NOT NULL,
                cns_domain TEXT NOT NULL,
                parent_id TEXT,
                location TEXT NOT NULL DEFAULT '',
                operational_function TEXT NOT NULL DEFAULT '',
                manufacturer TEXT NOT NULL DEFAULT '',
                model TEXT NOT NULL DEFAULT '',
                hardware_rev TEXT NOT NULL DEFAULT '',
                software_version TEXT NOT NULL DEFAULT '',
                operational_criticality TEXT NOT NULL,
                redundancy TEXT NOT NULL DEFAULT '',
                degraded_mode TEXT NOT NULL DEFAULT '',
                operational_owner TEXT NOT NULL DEFAULT '',
                engineering_owner TEXT NOT NULL DEFAULT '',
                conformity_route TEXT NOT NULL DEFAULT '',
                certificate_ref TEXT NOT NULL DEFAULT '',
                design_authority TEXT NOT NULL DEFAULT '',
                lifecycle_status TEXT NOT NULL,
                end_of_sale_date TEXT NOT NULL DEFAULT '',
                end_of_support_date TEXT NOT NULL DEFAULT '',
                spares_status TEXT NOT NULL DEFAULT '',
                repair_status TEXT NOT NULL DEFAULT '',
                lead_time_months INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS asset_relationships (
                id TEXT PRIMARY KEY,
                source_asset_id TEXT NOT NULL,
                target_asset_id TEXT NOT NULL,
                relationship_type TEXT NOT NULL,
                confirmed_by TEXT NOT NULL DEFAULT '',
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY(source_asset_id) REFERENCES assets(id) ON DELETE CASCADE,
                FOREIGN KEY(target_asset_id) REFERENCES assets(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS attachments (
                id TEXT PRIMARY KEY,
                target_type TEXT NOT NULL,
                target_id TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                stored_path TEXT NOT NULL,
                sha256_hash TEXT NOT NULL,
                size_bytes INTEGER NOT NULL DEFAULT 0,
                file_ext TEXT NOT NULL DEFAULT '',
                extracted_preview TEXT NOT NULL DEFAULT '',
                uploaded_by TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS evidence (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                evidence_type TEXT NOT NULL,
                originating_org TEXT NOT NULL DEFAULT '',
                pub_date TEXT NOT NULL DEFAULT '',
                source_authority TEXT NOT NULL,
                verification_status TEXT NOT NULL,
                temporal_validity TEXT NOT NULL,
                sha256_hash TEXT NOT NULL DEFAULT '',
                file_ref TEXT NOT NULL DEFAULT '',
                extracted_text TEXT NOT NULL DEFAULT '',
                reviewer TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS evidence_claims (
                id TEXT PRIMARY KEY,
                evidence_id TEXT NOT NULL,
                asset_id TEXT,
                claim_text TEXT NOT NULL,
                verified INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY(evidence_id) REFERENCES evidence(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS assessments (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL,
                version INTEGER NOT NULL DEFAULT 1,
                lifecycle_status TEXT NOT NULL,
                exposure_level TEXT NOT NULL,
                intervention_horizon TEXT NOT NULL,
                c_score INTEGER NOT NULL DEFAULT 1,
                e_score INTEGER NOT NULL DEFAULT 1,
                t_score INTEGER NOT NULL DEFAULT 1,
                m_score INTEGER NOT NULL DEFAULT 1,
                r_index INTEGER NOT NULL DEFAULT 1,
                manufacturer_notes TEXT NOT NULL DEFAULT '',
                maintainability_notes TEXT NOT NULL DEFAULT '',
                operational_notes TEXT NOT NULL DEFAULT '',
                safety_notes TEXT NOT NULL DEFAULT '',
                security_notes TEXT NOT NULL DEFAULT '',
                regulatory_notes TEXT NOT NULL DEFAULT '',
                economic_notes TEXT NOT NULL DEFAULT '',
                assessor TEXT NOT NULL DEFAULT '',
                approval_state TEXT NOT NULL DEFAULT 'Draft',
                content_hash TEXT,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(asset_id) REFERENCES assets(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS considerations (
                id TEXT PRIMARY KEY,
                asset_id TEXT,
                domain TEXT NOT NULL,
                consideration_type TEXT NOT NULL,
                description TEXT NOT NULL,
                consequence TEXT NOT NULL DEFAULT '',
                controls TEXT NOT NULL DEFAULT '',
                owner TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Open',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS resolution_options_v2 (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL,
                title TEXT NOT NULL,
                strategy_type TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                design_auth_implications TEXT NOT NULL DEFAULT '',
                regulatory_implications TEXT NOT NULL DEFAULT '',
                safety_requirements TEXT NOT NULL DEFAULT '',
                cybersecurity_implications TEXT NOT NULL DEFAULT '',
                continued_support_cost REAL NOT NULL DEFAULT 0,
                maintenance_cost REAL NOT NULL DEFAULT 0,
                spare_parts_cost REAL NOT NULL DEFAULT 0,
                mitigation_cost REAL NOT NULL DEFAULT 0,
                replacement_cost REAL NOT NULL DEFAULT 0,
                transition_cost REAL NOT NULL DEFAULT 0,
                training_cost REAL NOT NULL DEFAULT 0,
                decommissioning_cost REAL NOT NULL DEFAULT 0,
                residual_support_cost REAL NOT NULL DEFAULT 0,
                duration_months INTEGER NOT NULL DEFAULT 6,
                residual_exposure TEXT NOT NULL DEFAULT 'Moderate',
                criteria_scores_json TEXT NOT NULL DEFAULT '{}',
                pros TEXT NOT NULL DEFAULT '',
                cons TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY(asset_id) REFERENCES assets(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS evaluation_criteria (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                weight REAL NOT NULL DEFAULT 1.0,
                description TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS scoring_config (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                c_weight REAL NOT NULL DEFAULT 1.0,
                e_weight REAL NOT NULL DEFAULT 1.0,
                t_weight REAL NOT NULL DEFAULT 1.0,
                m_weight REAL NOT NULL DEFAULT 1.0,
                formula_mode TEXT NOT NULL DEFAULT 'product',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS decisions_v2 (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                asset_id TEXT,
                owner TEXT NOT NULL DEFAULT '',
                approver_role TEXT NOT NULL DEFAULT 'Decision authority',
                decision_required TEXT NOT NULL DEFAULT '',
                options_summary TEXT NOT NULL DEFAULT '',
                constraints_assumptions TEXT NOT NULL DEFAULT '',
                selected_decision TEXT NOT NULL DEFAULT '',
                rationale TEXT NOT NULL DEFAULT '',
                dissenting_views TEXT NOT NULL DEFAULT '',
                residual_exposure TEXT NOT NULL DEFAULT '',
                conditions TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Preparation',
                signed_by TEXT NOT NULL DEFAULT '',
                signed_at TEXT,
                seal_hash TEXT,
                pinned_refs_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS actions (
                id TEXT PRIMARY KEY,
                decision_id TEXT,
                asset_id TEXT,
                description TEXT NOT NULL,
                responsible_person TEXT NOT NULL DEFAULT '',
                due_date TEXT NOT NULL DEFAULT '',
                budget_k REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Planned',
                verification_evidence TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS methodologies (
                id TEXT PRIMARY KEY,
                reference TEXT NOT NULL,
                edition TEXT NOT NULL,
                application TEXT NOT NULL,
                criteria_json TEXT NOT NULL DEFAULT '[]',
                internal_guidance TEXT NOT NULL DEFAULT '',
                version_num INTEGER NOT NULL DEFAULT 1,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS regulatory_sources (
                id TEXT PRIMARY KEY,
                citation TEXT NOT NULL,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                version_date TEXT NOT NULL,
                scope_summary TEXT NOT NULL,
                version_num INTEGER NOT NULL DEFAULT 1,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS reg_update_queue (
                id TEXT PRIMARY KEY,
                reg_source_id TEXT NOT NULL,
                proposed_change TEXT NOT NULL,
                source_ref TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Pending Review',
                reviewed_by TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS regulatory_applicability (
                id TEXT PRIMARY KEY,
                reg_source_id TEXT NOT NULL,
                article_ref TEXT NOT NULL,
                asset_id TEXT,
                responsible_function TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Under Review',
                notes TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS meeting_minutes (
                id TEXT PRIMARY KEY,
                template_type TEXT NOT NULL,
                title TEXT NOT NULL,
                meeting_date TEXT NOT NULL,
                attendees TEXT NOT NULL DEFAULT '',
                linked_asset_ids TEXT NOT NULL DEFAULT '',
                agenda TEXT NOT NULL DEFAULT '',
                discussion_notes TEXT NOT NULL DEFAULT '',
                decisions_summary TEXT NOT NULL DEFAULT '',
                actions_summary TEXT NOT NULL DEFAULT '',
                created_by TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS ai_observations (
                id TEXT PRIMARY KEY,
                mode TEXT NOT NULL,
                target_asset_id TEXT,
                observation TEXT NOT NULL,
                why_it_matters TEXT NOT NULL DEFAULT '',
                relevant_record TEXT NOT NULL DEFAULT '',
                unknown_gap TEXT NOT NULL DEFAULT '',
                question TEXT NOT NULL,
                suggested_investigation TEXT NOT NULL DEFAULT '',
                potential_impact TEXT NOT NULL DEFAULT '',
                disposition TEXT NOT NULL DEFAULT 'Open',
                disposition_rationale TEXT NOT NULL DEFAULT '',
                model_used TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS audit_events_v2 (
                id TEXT PRIMARY KEY,
                actor TEXT NOT NULL,
                actor_type TEXT NOT NULL,
                action TEXT NOT NULL,
                target_record TEXT NOT NULL,
                details TEXT NOT NULL DEFAULT '',
                content_hash TEXT NOT NULL DEFAULT '',
                prev_hash TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS orphan_review_queue (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL,
                reason TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending Review',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS triggered_reviews (
                id TEXT PRIMARY KEY,
                trigger_reason TEXT NOT NULL,
                review_type TEXT NOT NULL,
                target_type TEXT NOT NULL,
                target_id TEXT NOT NULL,
                target_label TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending',
                reviewed_by TEXT NOT NULL DEFAULT '',
                review_notes TEXT NOT NULL DEFAULT '',
                verified_record_present INTEGER NOT NULL DEFAULT 0,
                completed_at TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS equipment_types (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                manufacturer TEXT NOT NULL DEFAULT '',
                model TEXT NOT NULL DEFAULT '',
                cns_domain TEXT NOT NULL DEFAULT '',
                hardware_rev TEXT NOT NULL DEFAULT '',
                software_version TEXT NOT NULL DEFAULT '',
                design_authority TEXT NOT NULL DEFAULT '',
                conformity_route TEXT NOT NULL DEFAULT '',
                lifecycle_status TEXT NOT NULL DEFAULT 'Supported',
                end_of_sale_date TEXT NOT NULL DEFAULT '',
                end_of_support_date TEXT NOT NULL DEFAULT '',
                spares_status TEXT NOT NULL DEFAULT '',
                repair_status TEXT NOT NULL DEFAULT '',
                lead_time_months INTEGER NOT NULL DEFAULT 0,
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS assessments_v2 (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL DEFAULT '',
                equipment_type_id TEXT,
                version INTEGER NOT NULL DEFAULT 1,
                lifecycle_status TEXT NOT NULL,
                exposure_level TEXT NOT NULL,
                intervention_horizon TEXT NOT NULL,
                c_score INTEGER NOT NULL DEFAULT 1,
                e_score INTEGER NOT NULL DEFAULT 1,
                t_score INTEGER NOT NULL DEFAULT 1,
                m_score INTEGER NOT NULL DEFAULT 1,
                r_index INTEGER NOT NULL DEFAULT 1,
                manufacturer_notes TEXT NOT NULL DEFAULT '',
                maintainability_notes TEXT NOT NULL DEFAULT '',
                operational_notes TEXT NOT NULL DEFAULT '',
                safety_notes TEXT NOT NULL DEFAULT '',
                security_notes TEXT NOT NULL DEFAULT '',
                regulatory_notes TEXT NOT NULL DEFAULT '',
                economic_notes TEXT NOT NULL DEFAULT '',
                assessor TEXT NOT NULL DEFAULT '',
                approval_state TEXT NOT NULL DEFAULT 'Draft',
                content_hash TEXT,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS resolution_options_v3 (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL DEFAULT '',
                equipment_type_ids_json TEXT NOT NULL DEFAULT '[]',
                impacted_asset_ids_json TEXT NOT NULL DEFAULT '[]',
                title TEXT NOT NULL,
                strategy_type TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                design_auth_implications TEXT NOT NULL DEFAULT '',
                regulatory_implications TEXT NOT NULL DEFAULT '',
                safety_requirements TEXT NOT NULL DEFAULT '',
                cybersecurity_implications TEXT NOT NULL DEFAULT '',
                continued_support_cost REAL NOT NULL DEFAULT 0,
                maintenance_cost REAL NOT NULL DEFAULT 0,
                spare_parts_cost REAL NOT NULL DEFAULT 0,
                mitigation_cost REAL NOT NULL DEFAULT 0,
                replacement_cost REAL NOT NULL DEFAULT 0,
                transition_cost REAL NOT NULL DEFAULT 0,
                training_cost REAL NOT NULL DEFAULT 0,
                decommissioning_cost REAL NOT NULL DEFAULT 0,
                residual_support_cost REAL NOT NULL DEFAULT 0,
                duration_months INTEGER NOT NULL DEFAULT 6,
                residual_exposure TEXT NOT NULL DEFAULT 'Moderate',
                criteria_scores_json TEXT NOT NULL DEFAULT '{}',
                pros TEXT NOT NULL DEFAULT '',
                cons TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS action_asset_deployments (
                id TEXT PRIMARY KEY,
                action_id TEXT NOT NULL,
                asset_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending',
                verified_by TEXT NOT NULL DEFAULT '',
                verified_at TEXT,
                verification_evidence TEXT NOT NULL DEFAULT '',
                FOREIGN KEY(action_id) REFERENCES actions(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            ",
            )
            .map_err(|e| e.to_string())?;
        let _ = self.conn.execute(
            "ALTER TABLE assets ADD COLUMN location_ids_json TEXT NOT NULL DEFAULT '[]'",
            [],
        );
        let _ = self.conn.execute("ALTER TABLE cns_locations ADD COLUMN latitude REAL", []);
        let _ = self.conn.execute("ALTER TABLE cns_locations ADD COLUMN longitude REAL", []);
        let _ = self.conn.execute("ALTER TABLE cns_locations ADD COLUMN altitude_m REAL", []);
        let _ = self.conn.execute("ALTER TABLE decisions_v2 ADD COLUMN funding_approved_by TEXT NOT NULL DEFAULT ''", []);
        let _ = self.conn.execute("ALTER TABLE decisions_v2 ADD COLUMN funding_approved_at TEXT", []);
        let _ = self.conn.execute("ALTER TABLE assets ADD COLUMN equipment_type_id TEXT", []);
        let _ = self.conn.execute("ALTER TABLE considerations ADD COLUMN equipment_type_ids_json TEXT NOT NULL DEFAULT '[]'", []);
        let _ = self.conn.execute("ALTER TABLE decisions_v2 ADD COLUMN equipment_type_ids_json TEXT NOT NULL DEFAULT '[]'", []);
        let _ = self.conn.execute("ALTER TABLE decisions_v2 ADD COLUMN impacted_asset_ids_json TEXT NOT NULL DEFAULT '[]'", []);
        let _ = self.conn.execute("ALTER TABLE actions ADD COLUMN equipment_type_ids_json TEXT NOT NULL DEFAULT '[]'", []);
        Ok(())
    }

    fn seed_reference_library(&self) -> Result<(), String> {
        let now = Utc::now().to_rfc3339();
        self.conn
            .execute(
                "INSERT OR IGNORE INTO scoring_config (id, c_weight, e_weight, t_weight, m_weight, formula_mode, updated_at)
                 VALUES (1, 1.0, 1.0, 1.0, 1.0, 'product', ?1)",
                params![now],
            )
            .map_err(|e| e.to_string())?;

        let meth_count: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM methodologies", [], |r| r.get(0))
            .unwrap_or(0);
        if meth_count == 0 {
            let defaults = [
                ("IEC-62402-2019", "IEC 62402:2019", "Edition 2.0 (2019-06)", "Principal obsolescence management lifecycle and governance methodology", r#"["Proactive obsolescence risk identification","Proportionate OMP","Resolution strategy & LCC trade-offs"]"#, "Primary lifecycle backbone; does not override ANSP SMS."),
                ("DOD-SD-22", "US DoD SD-22", "DMSMS Guidebook (2022)", "DMSMS identification, monitoring, forecasting and mitigation", r#"["Multi-tier supplier & COTS monitoring","LTB, emulation, redesign, substitution"]"#, "Applied for COTS hardware/software forecasting."),
                ("EN-9278-2018", "EN 9278:2018", "2018", "Aerospace obsolescence management principles", r#"["Configuration baseline control","Design authority coordination"]"#, "Bridges OEM DPO obligations with ANSP lifecycle planning."),
                ("IAEA-SSG-48", "IAEA SSG-48", "2018", "Safety significance, technological obsolescence and proactive lifecycle management", r#"["Separation of ageing from safety acceptability","Proactive ageing management"]"#, "Adopted for high-criticality safety framing."),
                ("ISO-55001", "ISO 55001", "2014 / 2024", "Asset lifecycle and investment governance", r#"["Line-of-sight between asset condition, risk, and CapEx"]"#, "Supports portfolio investment justification."),
                ("IEC-60300", "IEC 60300 series", "Dependability Management", "Dependability and supporting lifecycle considerations", r#"["RAMT continuity","Spare-parts & repair modelling"]"#, "Used in maintainability & spares assessment sections."),
            ];
            for (id, reference, edition, app, crit, guide) in defaults {
                self.conn.execute(
                    "INSERT INTO methodologies (id, reference, edition, application, criteria_json, internal_guidance, version_num, updated_at)
                     VALUES (?1,?2,?3,?4,?5,?6,1,?7)",
                    params![id, reference, edition, app, crit, guide, now],
                ).map_err(|e| e.to_string())?;
            }
        }

        let reg_count: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM regulatory_sources", [], |r| r.get(0))
            .unwrap_or(0);
        if reg_count == 0 {
            let regs = [
                ("EU-2018-1139", "Regulation (EU) 2018/1139", "EASA Basic Regulation (Common rules in civil aviation)", "Binding Regulation", "2018-07-04", "Establishes essential requirements for ATM/ANS systems, constituents, and safety oversight."),
                ("EU-2017-373", "Regulation (EU) 2017/373", "ATM/ANS Common Requirements & Functional System Changes", "Implementing / Delegated Act", "2017-03-01", "Governs ANSP functional-system change management (ATM/ANS.OR.A.045) and safety assessment."),
                ("EU-2023-1768", "Regulation (EU) 2023/1768", "ATM/ANS Equipment Conformity Assessment (SoC / DDC)", "Implementing / Delegated Act", "2023-07-14", "Distinguishes equipment conformity (SoC / DDC) from ANSP operational integration."),
                ("EU-2023-1769", "Regulation (EU) 2023/1769", "Design & Production Organisation (DPO) Requirements", "Implementing / Delegated Act", "2023-07-14", "Defines Design Authority / DPO obligations for ATM/ANS equipment design changes."),
                ("EU-2023-203", "Regulation (EU) 2023/203", "Information Security Management System (Part-IS)", "Implementing / Delegated Act", "2023-02-22", "Requires identification and management of information security risks, including unsupported software."),
            ];
            for (id, cit, title, cat, vd, scope) in regs {
                self.conn.execute(
                    "INSERT INTO regulatory_sources (id, citation, title, category, version_date, scope_summary, version_num, updated_at)
                     VALUES (?1,?2,?3,?4,?5,?6,1,?7)",
                    params![id, cit, title, cat, vd, scope, now],
                ).map_err(|e| e.to_string())?;
            }
        }

        let dom_count: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM cns_domains", [], |r| r.get(0))
            .unwrap_or(0);
        if dom_count == 0 {
            let domains = [
                ("dom-gg-comms", "Ground-Ground Comms", "Communication", "Inter-centre and tower voice/hotline switching (VCS, VoIP, MFC/ATS-QSIG)."),
                ("dom-ag-comms", "Air-Ground Comms", "Communication", "VHF/UHF airband transmitters, receivers, and emergency backup radios."),
                ("dom-data-comms", "Data Comms", "Communication", "AMHS/AFTN, OLDI/FMTP, ASTERIX distribution, and CPDLC/datalink."),
                ("dom-networks", "Networks", "Communication", "MPLS/SDH WAN, microwave links, PTP/NTP timing, and CNS LAN infrastructure."),
                ("dom-nav", "Navigation", "Navigation", "ILS, VOR/DME, NDB, and GBAS precision approach and en-route aids."),
                ("dom-surv", "Surveillance", "Surveillance", "PSR, MSSR Mode-S, WAM, and ADS-B surveillance sensors and trackers."),
                ("dom-infra", "Supporting Infrastructure", "Supporting Infrastructure", "Shared real-time OS platforms, power/UPS, masts, and environmental systems."),
            ];
            for (id, name, grp, desc) in domains {
                self.conn.execute(
                    "INSERT INTO cns_domains (id, name, parent_group, description, created_at) VALUES (?1,?2,?3,?4,?5)",
                    params![id, name, grp, desc, now],
                ).map_err(|e| e.to_string())?;
            }
        }

        let crit_count: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM evaluation_criteria", [], |r| r.get(0))
            .unwrap_or(0);
        if crit_count == 0 {
            let crits = [
                ("crit-tech", "Technical Feasibility & Maintainability", 0.30, "Ease of integration, spares, and long-term maintainability."),
                ("crit-ops", "Operational Transition & Continuity", 0.25, "Downtime risk, degraded-mode impact, and training burden."),
                ("crit-reg", "Design Authority & Regulatory Pathway", 0.25, "Clarity of DPO/SoC/EU 2017/373 change assurance."),
                ("crit-cost", "Lifecycle Cost Proportionality", 0.20, "Total 9-category lifecycle cost vs. exposure reduction."),
            ];
            for (id, name, weight, desc) in crits {
                self.conn.execute(
                    "INSERT INTO evaluation_criteria (id, name, weight, description) VALUES (?1,?2,?3,?4)",
                    params![id, name, weight, desc],
                ).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    pub fn log_audit(
        &self,
        actor: &str,
        actor_type: &str,
        action: &str,
        target_record: &str,
        details: &str,
        content_hash: &str,
    ) -> Result<(), String> {
        let prev_hash: String = self
            .conn
            .query_row(
                "SELECT content_hash FROM audit_events_v2 ORDER BY created_at DESC LIMIT 1",
                [],
                |r| r.get(0),
            )
            .unwrap_or_else(|_| "GENESIS".to_string());

        let now = Utc::now().to_rfc3339();
        let chain_input = format!("{}|{}|{}|{}|{}|{}|{}", prev_hash, actor, actor_type, action, target_record, details, content_hash);
        let mut hasher = Sha256::new();
        hasher.update(chain_input.as_bytes());
        let event_hash = if content_hash.is_empty() {
            hex::encode(hasher.finalize())
        } else {
            content_hash.to_string()
        };

        self.conn
            .execute(
                "INSERT INTO audit_events_v2 (id, actor, actor_type, action, target_record, details, content_hash, prev_hash, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    Uuid::new_v4().to_string(),
                    actor,
                    actor_type,
                    action,
                    target_record,
                    details,
                    event_hash,
                    prev_hash,
                    now
                ],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_scoring_config(&self) -> ScoringConfig {
        self.conn
            .query_row(
                "SELECT c_weight, e_weight, t_weight, m_weight, formula_mode, updated_at FROM scoring_config WHERE id = 1",
                [],
                |r| {
                    Ok(ScoringConfig {
                        c_weight: r.get(0)?,
                        e_weight: r.get(1)?,
                        t_weight: r.get(2)?,
                        m_weight: r.get(3)?,
                        formula_mode: r.get(4)?,
                        updated_at: r.get(5)?,
                    })
                },
            )
            .unwrap_or_else(|_| ScoringConfig {
                c_weight: 1.0,
                e_weight: 1.0,
                t_weight: 1.0,
                m_weight: 1.0,
                formula_mode: "product".to_string(),
                updated_at: Utc::now().to_rfc3339(),
            })
    }

    pub fn save_scoring_config(&self, cfg: &ScoringConfig) -> Result<(), String> {
        self.conn
            .execute(
                "UPDATE scoring_config SET c_weight=?1, e_weight=?2, t_weight=?3, m_weight=?4, formula_mode=?5, updated_at=?6 WHERE id = 1",
                params![cfg.c_weight, cfg.e_weight, cfg.t_weight, cfg.m_weight, cfg.formula_mode, Utc::now().to_rfc3339()],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn compute_r_index(&self, c: i32, e: i32, t: i32, m: i32) -> i32 {
        let cfg = self.get_scoring_config();
        let cf = (c.max(1) as f64) * cfg.c_weight;
        let ef = (e.max(1) as f64) * cfg.e_weight;
        let tf = (t.max(1) as f64) * cfg.t_weight;
        let mf = (m.max(1) as f64) * cfg.m_weight;
        if cfg.formula_mode == "weighted_sum" {
            ((cf + ef + tf + mf) * 10.0).round() as i32
        } else {
            (cf * ef * tf * mf).round() as i32
        }
    }

    pub fn get_workspace_bundle(&self) -> Result<WorkspaceBundle, String> {
        let mut dom_stmt = self.conn.prepare("SELECT id, name, parent_group, description, created_at FROM cns_domains ORDER BY parent_group, name").map_err(|e| e.to_string())?;
        let cns_domains = dom_stmt.query_map([], |r| {
            Ok(CnsDomainDef { id: r.get(0)?, name: r.get(1)?, parent_group: r.get(2)?, description: r.get(3)?, created_at: r.get(4)? })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut loc_stmt = self.conn.prepare("SELECT id, code, name, location_type, region, latitude, longitude, altitude_m, notes, created_at FROM cns_locations ORDER BY location_type, code").map_err(|e| e.to_string())?;
        let locations = loc_stmt.query_map([], |r| {
            Ok(CnsLocation {
                id: r.get(0)?, code: r.get(1)?, name: r.get(2)?, location_type: r.get(3)?,
                region: r.get(4)?, latitude: r.get(5)?, longitude: r.get(6)?, altitude_m: r.get(7)?,
                notes: r.get(8)?, created_at: r.get(9)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut orp_stmt = self.conn.prepare("SELECT id, asset_id, reason, status, created_at FROM orphan_review_queue ORDER BY created_at DESC").map_err(|e| e.to_string())?;
        let orphan_review_queue = orp_stmt.query_map([], |r| {
            Ok(OrphanReviewItem {
                id: r.get(0)?, asset_id: r.get(1)?, reason: r.get(2)?, status: r.get(3)?, created_at: r.get(4)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut eq_stmt = self.conn.prepare(
            "SELECT id, code, name, manufacturer, model, cns_domain, hardware_rev, software_version,
                    design_authority, conformity_route, lifecycle_status, end_of_sale_date, end_of_support_date,
                    spares_status, repair_status, lead_time_months, notes, created_at, updated_at
             FROM equipment_types ORDER BY cns_domain, code"
        ).map_err(|e| e.to_string())?;
        let equipment_types = eq_stmt.query_map([], |r| {
            Ok(EquipmentType {
                id: r.get(0)?, code: r.get(1)?, name: r.get(2)?, manufacturer: r.get(3)?,
                model: r.get(4)?, cns_domain: r.get(5)?, hardware_rev: r.get(6)?, software_version: r.get(7)?,
                design_authority: r.get(8)?, conformity_route: r.get(9)?, lifecycle_status: r.get(10)?,
                end_of_sale_date: r.get(11)?, end_of_support_date: r.get(12)?, spares_status: r.get(13)?,
                repair_status: r.get(14)?, lead_time_months: r.get(15)?, notes: r.get(16)?,
                created_at: r.get(17)?, updated_at: r.get(18)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut a_stmt = self.conn.prepare(
            "SELECT id, code, name, description, hierarchy_level, cns_domain, parent_id, location, operational_function,
                    manufacturer, model, hardware_rev, software_version, operational_criticality, redundancy, degraded_mode,
                    operational_owner, engineering_owner, conformity_route, certificate_ref, design_authority,
                    lifecycle_status, end_of_sale_date, end_of_support_date, spares_status, repair_status, lead_time_months,
                    created_at, updated_at, location_ids_json, equipment_type_id FROM assets ORDER BY cns_domain, code"
        ).map_err(|e| e.to_string())?;
        let assets = a_stmt
            .query_map([], |r| {
                let loc_json: String = r.get(29)?;
                let location_ids: Vec<String> = serde_json::from_str(&loc_json).unwrap_or_default();
                Ok(CnsAsset {
                    id: r.get(0)?, code: r.get(1)?, name: r.get(2)?, description: r.get(3)?,
                    hierarchy_level: r.get(4)?, cns_domain: r.get(5)?, equipment_type_id: r.get(30)?, parent_id: r.get(6)?,
                    location_ids,
                    location: r.get(7)?, operational_function: r.get(8)?, manufacturer: r.get(9)?,
                    model: r.get(10)?, hardware_rev: r.get(11)?, software_version: r.get(12)?,
                    operational_criticality: r.get(13)?, redundancy: r.get(14)?, degraded_mode: r.get(15)?,
                    operational_owner: r.get(16)?, engineering_owner: r.get(17)?, conformity_route: r.get(18)?,
                    certificate_ref: r.get(19)?, design_authority: r.get(20)?, lifecycle_status: r.get(21)?,
                    end_of_sale_date: r.get(22)?, end_of_support_date: r.get(23)?, spares_status: r.get(24)?,
                    repair_status: r.get(25)?, lead_time_months: r.get(26)?, created_at: r.get(27)?, updated_at: r.get(28)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        let mut d_stmt = self.conn.prepare("SELECT id, source_asset_id, target_asset_id, relationship_type, confirmed_by, notes, created_at FROM asset_relationships").map_err(|e| e.to_string())?;
        let dependencies = d_stmt.query_map([], |r| {
            Ok(AssetDependency {
                id: r.get(0)?, source_asset_id: r.get(1)?, target_asset_id: r.get(2)?,
                relationship_type: r.get(3)?, confirmed_by: r.get(4)?, notes: r.get(5)?, created_at: r.get(6)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut att_stmt = self.conn.prepare("SELECT id, target_type, target_id, original_filename, stored_path, sha256_hash, size_bytes, file_ext, extracted_preview, uploaded_by, created_at FROM attachments ORDER BY created_at DESC").map_err(|e| e.to_string())?;
        let attachments = att_stmt.query_map([], |r| {
            let sz: i64 = r.get(6)?;
            Ok(AttachedFile {
                id: r.get(0)?, target_type: r.get(1)?, target_id: r.get(2)?, original_filename: r.get(3)?,
                stored_path: r.get(4)?, sha256_hash: r.get(5)?, size_bytes: sz.max(0) as u64,
                file_ext: r.get(7)?, extracted_preview: r.get(8)?, uploaded_by: r.get(9)?, created_at: r.get(10)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut e_stmt = self.conn.prepare("SELECT id, title, description, evidence_type, originating_org, pub_date, source_authority, verification_status, temporal_validity, sha256_hash, file_ref, extracted_text, reviewer, created_at FROM evidence ORDER BY created_at DESC").map_err(|e| e.to_string())?;
        let evidence = e_stmt.query_map([], |r| {
            Ok(EvidenceRecord {
                id: r.get(0)?, title: r.get(1)?, description: r.get(2)?, evidence_type: r.get(3)?,
                originating_org: r.get(4)?, pub_date: r.get(5)?, source_authority: r.get(6)?,
                verification_status: r.get(7)?, temporal_validity: r.get(8)?, sha256_hash: r.get(9)?,
                file_ref: r.get(10)?, extracted_text: r.get(11)?, reviewer: r.get(12)?, created_at: r.get(13)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut c_stmt = self.conn.prepare("SELECT id, evidence_id, asset_id, claim_text, verified, created_at FROM evidence_claims").map_err(|e| e.to_string())?;
        let claims = c_stmt.query_map([], |r| {
            let v: i32 = r.get(4)?;
            Ok(EvidenceClaim {
                id: r.get(0)?, evidence_id: r.get(1)?, asset_id: r.get(2)?, claim_text: r.get(3)?, verified: v != 0, created_at: r.get(5)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut as_stmt = self.conn.prepare("SELECT id, asset_id, equipment_type_id, version, lifecycle_status, exposure_level, intervention_horizon, c_score, e_score, t_score, m_score, r_index, manufacturer_notes, maintainability_notes, operational_notes, safety_notes, security_notes, regulatory_notes, economic_notes, assessor, approval_state, content_hash, updated_at FROM assessments_v2 ORDER BY version DESC, updated_at DESC").map_err(|e| e.to_string())?;
        let assessments = as_stmt.query_map([], |r| {
            Ok(ObsolescenceAssessment {
                id: r.get(0)?, asset_id: r.get(1)?, equipment_type_id: r.get(2)?, version: r.get(3)?, lifecycle_status: r.get(4)?,
                exposure_level: r.get(5)?, intervention_horizon: r.get(6)?, c_score: r.get(7)?,
                e_score: r.get(8)?, t_score: r.get(9)?, m_score: r.get(10)?, r_index: r.get(11)?,
                manufacturer_notes: r.get(12)?, maintainability_notes: r.get(13)?, operational_notes: r.get(14)?,
                safety_notes: r.get(15)?, security_notes: r.get(16)?, regulatory_notes: r.get(17)?,
                economic_notes: r.get(18)?, assessor: r.get(19)?, approval_state: r.get(20)?,
                content_hash: r.get(21)?, updated_at: r.get(22)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut co_stmt = self.conn.prepare("SELECT id, asset_id, equipment_type_ids_json, domain, consideration_type, description, consequence, controls, owner, status, created_at FROM considerations ORDER BY created_at DESC").map_err(|e| e.to_string())?;
        let considerations = co_stmt.query_map([], |r| {
            let eq_json: String = r.get(2)?;
            let equipment_type_ids: Vec<String> = serde_json::from_str(&eq_json).unwrap_or_default();
            Ok(ConsiderationItem {
                id: r.get(0)?, asset_id: r.get(1)?, equipment_type_ids, domain: r.get(3)?, consideration_type: r.get(4)?,
                description: r.get(5)?, consequence: r.get(6)?, controls: r.get(7)?,
                owner: r.get(8)?, status: r.get(9)?, created_at: r.get(10)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut ro_stmt = self.conn.prepare(
            "SELECT id, asset_id, equipment_type_ids_json, impacted_asset_ids_json, title, strategy_type, description, design_auth_implications, regulatory_implications, safety_requirements, cybersecurity_implications,
                    continued_support_cost, maintenance_cost, spare_parts_cost, mitigation_cost, replacement_cost, transition_cost, training_cost, decommissioning_cost, residual_support_cost,
                    duration_months, residual_exposure, criteria_scores_json, pros, cons, created_at FROM resolution_options_v3"
        ).map_err(|e| e.to_string())?;
        let resolution_options = ro_stmt.query_map([], |r| {
            let eq_json: String = r.get(2)?;
            let imp_json: String = r.get(3)?;
            Ok(ResolutionOption {
                id: r.get(0)?, asset_id: r.get(1)?,
                equipment_type_ids: serde_json::from_str(&eq_json).unwrap_or_default(),
                impacted_asset_ids: serde_json::from_str(&imp_json).unwrap_or_default(),
                title: r.get(4)?, strategy_type: r.get(5)?,
                description: r.get(6)?, design_auth_implications: r.get(7)?, regulatory_implications: r.get(8)?,
                safety_requirements: r.get(9)?, cybersecurity_implications: r.get(10)?,
                continued_support_cost: r.get(11)?, maintenance_cost: r.get(12)?, spare_parts_cost: r.get(13)?,
                mitigation_cost: r.get(14)?, replacement_cost: r.get(15)?, transition_cost: r.get(16)?,
                training_cost: r.get(17)?, decommissioning_cost: r.get(18)?, residual_support_cost: r.get(19)?,
                duration_months: r.get(20)?, residual_exposure: r.get(21)?, criteria_scores_json: r.get(22)?,
                pros: r.get(23)?, cons: r.get(24)?, created_at: r.get(25)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut ec_stmt = self.conn.prepare("SELECT id, name, weight, description FROM evaluation_criteria").map_err(|e| e.to_string())?;
        let evaluation_criteria = ec_stmt.query_map([], |r| {
            Ok(EvaluationCriterion { id: r.get(0)?, name: r.get(1)?, weight: r.get(2)?, description: r.get(3)? })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut dec_stmt = self.conn.prepare("SELECT id, title, asset_id, equipment_type_ids_json, impacted_asset_ids_json, owner, approver_role, decision_required, options_summary, constraints_assumptions, selected_decision, rationale, dissenting_views, residual_exposure, conditions, status, signed_by, signed_at, seal_hash, pinned_refs_json, updated_at, funding_approved_by, funding_approved_at FROM decisions_v2 ORDER BY updated_at DESC").map_err(|e| e.to_string())?;
        let decisions = dec_stmt.query_map([], |r| {
            let eq_json: String = r.get(3)?;
            let imp_json: String = r.get(4)?;
            Ok(GovernanceDecision {
                id: r.get(0)?, title: r.get(1)?, asset_id: r.get(2)?,
                equipment_type_ids: serde_json::from_str(&eq_json).unwrap_or_default(),
                impacted_asset_ids: serde_json::from_str(&imp_json).unwrap_or_default(),
                owner: r.get(5)?, approver_role: r.get(6)?,
                decision_required: r.get(7)?, options_summary: r.get(8)?, constraints_assumptions: r.get(9)?,
                selected_decision: r.get(10)?, rationale: r.get(11)?, dissenting_views: r.get(12)?,
                residual_exposure: r.get(13)?, conditions: r.get(14)?, status: r.get(15)?,
                signed_by: r.get(16)?, signed_at: r.get(17)?, seal_hash: r.get(18)?, pinned_refs_json: r.get(19)?, updated_at: r.get(20)?,
                funding_approved_by: r.get(21)?, funding_approved_at: r.get(22)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut dep_act_stmt = self.conn.prepare("SELECT id, action_id, asset_id, status, verified_by, verified_at, verification_evidence FROM action_asset_deployments").map_err(|e| e.to_string())?;
        let all_deployments = dep_act_stmt.query_map([], |r| {
            Ok(ActionAssetDeployment {
                id: r.get(0)?, action_id: r.get(1)?, asset_id: r.get(2)?, status: r.get(3)?,
                verified_by: r.get(4)?, verified_at: r.get(5)?, verification_evidence: r.get(6)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut act_stmt = self.conn.prepare("SELECT id, decision_id, asset_id, equipment_type_ids_json, description, responsible_person, due_date, budget_k, status, verification_evidence, created_at FROM actions ORDER BY due_date ASC").map_err(|e| e.to_string())?;
        let actions = act_stmt.query_map([], |r| {
            let aid: String = r.get(0)?;
            let eq_json: String = r.get(3)?;
            let deployments = all_deployments.iter().filter(|d| d.action_id == aid).cloned().collect();
            Ok(InterventionAction {
                id: aid, decision_id: r.get(1)?, asset_id: r.get(2)?,
                equipment_type_ids: serde_json::from_str(&eq_json).unwrap_or_default(),
                deployments,
                description: r.get(4)?,
                responsible_person: r.get(5)?, due_date: r.get(6)?, budget_k: r.get(7)?,
                status: r.get(8)?, verification_evidence: r.get(9)?, created_at: r.get(10)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut m_stmt = self.conn.prepare("SELECT id, reference, edition, application, criteria_json, internal_guidance, version_num, updated_at FROM methodologies ORDER BY reference").map_err(|e| e.to_string())?;
        let methodologies = m_stmt.query_map([], |r| {
            Ok(MethodologyVersion {
                id: r.get(0)?, reference: r.get(1)?, edition: r.get(2)?, application: r.get(3)?,
                criteria_json: r.get(4)?, internal_guidance: r.get(5)?, version_num: r.get(6)?, updated_at: r.get(7)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut rs_stmt = self.conn.prepare("SELECT id, citation, title, category, version_date, scope_summary, version_num, updated_at FROM regulatory_sources ORDER BY citation").map_err(|e| e.to_string())?;
        let reg_sources = rs_stmt.query_map([], |r| {
            Ok(RegulatorySource {
                id: r.get(0)?, citation: r.get(1)?, title: r.get(2)?, category: r.get(3)?,
                version_date: r.get(4)?, scope_summary: r.get(5)?, version_num: r.get(6)?, updated_at: r.get(7)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut ru_stmt = self.conn.prepare("SELECT id, reg_source_id, proposed_change, source_ref, status, reviewed_by, created_at FROM reg_update_queue ORDER BY created_at DESC").map_err(|e| e.to_string())?;
        let reg_update_queue = ru_stmt.query_map([], |r| {
            Ok(RegUpdateQueueItem {
                id: r.get(0)?, reg_source_id: r.get(1)?, proposed_change: r.get(2)?,
                source_ref: r.get(3)?, status: r.get(4)?, reviewed_by: r.get(5)?, created_at: r.get(6)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut reg_stmt = self.conn.prepare("SELECT id, reg_source_id, article_ref, asset_id, responsible_function, status, notes, updated_at FROM regulatory_applicability").map_err(|e| e.to_string())?;
        let reg_applicability = reg_stmt.query_map([], |r| {
            Ok(RegulatoryApplicability {
                id: r.get(0)?, reg_source_id: r.get(1)?, article_ref: r.get(2)?, asset_id: r.get(3)?,
                responsible_function: r.get(4)?, status: r.get(5)?, notes: r.get(6)?, updated_at: r.get(7)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let meeting_minutes = self.list_meeting_minutes()?;

        let mut tr_stmt = self.conn.prepare("SELECT id, trigger_reason, review_type, target_type, target_id, target_label, status, reviewed_by, review_notes, verified_record_present, completed_at, created_at FROM triggered_reviews ORDER BY CASE WHEN status='Pending' THEN 0 ELSE 1 END, created_at DESC").map_err(|e| e.to_string())?;
        let triggered_reviews = tr_stmt.query_map([], |r| {
            let vp: i32 = r.get(9)?;
            Ok(TriggeredReview {
                id: r.get(0)?, trigger_reason: r.get(1)?, review_type: r.get(2)?, target_type: r.get(3)?,
                target_id: r.get(4)?, target_label: r.get(5)?, status: r.get(6)?, reviewed_by: r.get(7)?,
                review_notes: r.get(8)?, verified_record_present: vp != 0, completed_at: r.get(10)?, created_at: r.get(11)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut obs_stmt = self.conn.prepare("SELECT id, mode, target_asset_id, observation, why_it_matters, relevant_record, unknown_gap, question, suggested_investigation, potential_impact, disposition, disposition_rationale, model_used, created_at FROM ai_observations ORDER BY created_at DESC").map_err(|e| e.to_string())?;
        let ai_observations = obs_stmt.query_map([], |r| {
            Ok(AiObservation {
                id: r.get(0)?, mode: r.get(1)?, target_asset_id: r.get(2)?, observation: r.get(3)?,
                why_it_matters: r.get(4)?, relevant_record: r.get(5)?, unknown_gap: r.get(6)?,
                question: r.get(7)?, suggested_investigation: r.get(8)?, potential_impact: r.get(9)?,
                disposition: r.get(10)?, disposition_rationale: r.get(11)?, model_used: r.get(12)?, created_at: r.get(13)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        let mut aud_stmt = self.conn.prepare("SELECT id, actor, actor_type, action, target_record, details, content_hash, prev_hash, created_at FROM audit_events_v2 ORDER BY created_at DESC LIMIT 300").map_err(|e| e.to_string())?;
        let audit_events = aud_stmt.query_map([], |r| {
            Ok(AuditEvent {
                id: r.get(0)?, actor: r.get(1)?, actor_type: r.get(2)?, action: r.get(3)?,
                target_record: r.get(4)?, details: r.get(5)?, content_hash: r.get(6)?, prev_hash: r.get(7)?, created_at: r.get(8)?,
            })
        }).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        Ok(WorkspaceBundle {
            cns_domains,
            locations,
            assets,
            orphan_review_queue,
            dependencies,
            attachments,
            evidence,
            claims,
            assessments,
            considerations,
            resolution_options,
            evaluation_criteria,
            scoring_config: self.get_scoring_config(),
            decisions,
            actions,
            methodologies,
            reg_sources,
            reg_update_queue,
            reg_applicability,
            meeting_minutes,
            equipment_types,
            triggered_reviews,
            omp_policy: self.get_omp_policy(),
            ai_observations,
            audit_events,
        })
    }

    pub fn list_meeting_minutes(&self) -> Result<Vec<MeetingMinute>, String> {
        let mut stmt = self.conn.prepare(
            "SELECT id, template_type, title, meeting_date, attendees, linked_asset_ids, agenda, discussion_notes, decisions_summary, actions_summary, created_by, created_at, updated_at
             FROM meeting_minutes ORDER BY meeting_date DESC, updated_at DESC"
        ).map_err(|e| e.to_string())?;
        let rows = stmt.query_map([], |r| {
            Ok(MeetingMinute {
                id: r.get(0)?, template_type: r.get(1)?, title: r.get(2)?, meeting_date: r.get(3)?,
                attendees: r.get(4)?, linked_asset_ids: r.get(5)?, agenda: r.get(6)?,
                discussion_notes: r.get(7)?, decisions_summary: r.get(8)?, actions_summary: r.get(9)?,
                created_by: r.get(10)?, created_at: r.get(11)?, updated_at: r.get(12)?,
            })
        }).map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn upsert_meeting_minute(&self, m: &MeetingMinute) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO meeting_minutes (id, template_type, title, meeting_date, attendees, linked_asset_ids, agenda, discussion_notes, decisions_summary, actions_summary, created_by, created_at, updated_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)
             ON CONFLICT(id) DO UPDATE SET
                template_type=excluded.template_type, title=excluded.title, meeting_date=excluded.meeting_date,
                attendees=excluded.attendees, linked_asset_ids=excluded.linked_asset_ids, agenda=excluded.agenda,
                discussion_notes=excluded.discussion_notes, decisions_summary=excluded.decisions_summary,
                actions_summary=excluded.actions_summary, updated_at=excluded.updated_at",
            params![
                m.id, m.template_type, m.title, m.meeting_date, m.attendees, m.linked_asset_ids,
                m.agenda, m.discussion_notes, m.decisions_summary, m.actions_summary, m.created_by,
                m.created_at, Utc::now().to_rfc3339()
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn search_meeting_minutes_bm25(&self, query: &str) -> Result<Vec<MeetingSearchResult>, String> {
        let minutes = self.list_meeting_minutes()?;
        let q_tokens: Vec<String> = tokenize(query);
        if q_tokens.is_empty() {
            return Ok(minutes.into_iter().map(|m| MeetingSearchResult { minute: m, score: 0.0 }).collect());
        }

        let docs: Vec<Vec<String>> = minutes
            .iter()
            .map(|m| {
                let text = format!(
                    "{} {} {} {} {} {} {}",
                    m.title, m.template_type, m.attendees, m.agenda, m.discussion_notes, m.decisions_summary, m.actions_summary
                );
                tokenize(&text)
            })
            .collect();

        let n = docs.len() as f64;
        let avg_dl = if docs.is_empty() {
            1.0
        } else {
            docs.iter().map(|d| d.len() as f64).sum::<f64>() / n
        };

        let mut df: HashMap<String, usize> = HashMap::new();
        for d in &docs {
            let uniq: HashSet<&String> = d.iter().collect();
            for term in uniq {
                *df.entry(term.clone()).or_insert(0) += 1;
            }
        }

        let k1 = 1.5;
        let b = 0.75;
        let mut results: Vec<MeetingSearchResult> = Vec::new();

        for (idx, doc_tokens) in docs.iter().enumerate() {
            let dl = doc_tokens.len() as f64;
            let mut tf_map: HashMap<&str, usize> = HashMap::new();
            for t in doc_tokens {
                *tf_map.entry(t.as_str()).or_insert(0) += 1;
            }

            let mut score = 0.0;
            for qt in &q_tokens {
                let f = *tf_map.get(qt.as_str()).unwrap_or(&0) as f64;
                if f > 0.0 {
                    let df_q = *df.get(qt).unwrap_or(&0) as f64;
                    let idf = ((n - df_q + 0.5) / (df_q + 0.5) + 1.0).ln();
                    let denom = f + k1 * (1.0 - b + b * (dl / avg_dl.max(1.0)));
                    score += idf * ((f * (k1 + 1.0)) / denom);
                }
            }
            if score > 0.0 {
                results.push(MeetingSearchResult {
                    minute: minutes[idx].clone(),
                    score,
                });
            }
        }

        results.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal));
        Ok(results)
    }

    pub fn insert_attachment(&self, att: &AttachedFile) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO attachments (id, target_type, target_id, original_filename, stored_path, sha256_hash, size_bytes, file_ext, extracted_preview, uploaded_by, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)",
            params![
                att.id, att.target_type, att.target_id, att.original_filename, att.stored_path,
                att.sha256_hash, att.size_bytes as i64, att.file_ext, att.extracted_preview,
                att.uploaded_by, att.created_at
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn clear_portfolio_data(&self) -> Result<(), String> {
        self.conn.execute_batch(
            "
            DELETE FROM asset_relationships;
            DELETE FROM evidence_claims;
            DELETE FROM assessments_v2;
            DELETE FROM assessments;
            DELETE FROM considerations;
            DELETE FROM resolution_options_v3;
            DELETE FROM resolution_options_v2;
            DELETE FROM action_asset_deployments;
            DELETE FROM decisions_v2;
            DELETE FROM actions;
            DELETE FROM regulatory_applicability;
            DELETE FROM meeting_minutes;
            DELETE FROM ai_observations;
            DELETE FROM evidence;
            DELETE FROM assets;
            DELETE FROM equipment_types;
            DELETE FROM cns_locations;
            DELETE FROM orphan_review_queue;
            DELETE FROM triggered_reviews;
            "
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn import_bundle_data(&self, bundle: &WorkspaceBundle) -> Result<(), String> {
        self.clear_portfolio_data()?;
        for d in &bundle.cns_domains {
            self.upsert_cns_domain(d)?;
        }
        for l in &bundle.locations {
            self.upsert_cns_location(l)?;
        }
        for eq in &bundle.equipment_types {
            self.upsert_equipment_type(eq)?;
        }
        for a in &bundle.assets {
            self.upsert_asset(a)?;
        }
        for dep in &bundle.dependencies {
            self.upsert_dependency(dep)?;
        }
        for ev in &bundle.evidence {
            self.upsert_evidence(ev)?;
        }
        for cl in &bundle.claims {
            self.upsert_claim(cl)?;
        }
        for ass in &bundle.assessments {
            self.upsert_assessment(ass)?;
        }
        for con in &bundle.considerations {
            self.upsert_consideration(con)?;
        }
        for opt in &bundle.resolution_options {
            self.upsert_resolution_option(opt)?;
        }
        for dec in &bundle.decisions {
            self.upsert_decision(dec)?;
        }
        for act in &bundle.actions {
            self.upsert_action(act)?;
        }
        for ra in &bundle.reg_applicability {
            self.upsert_reg_applicability(ra)?;
        }
        for mm in &bundle.meeting_minutes {
            self.upsert_meeting_minute(mm)?;
        }
        Ok(())
    }

    pub fn upsert_cns_domain(&self, d: &CnsDomainDef) -> Result<(), String> {
        let old_name: Option<String> = self
            .conn
            .query_row("SELECT name FROM cns_domains WHERE id = ?1", params![d.id], |r| r.get(0))
            .ok();
        self.conn.execute(
            "INSERT INTO cns_domains (id, name, parent_group, description, created_at) VALUES (?1,?2,?3,?4,?5)
             ON CONFLICT(id) DO UPDATE SET name=excluded.name, parent_group=excluded.parent_group, description=excluded.description",
            params![d.id, d.name, d.parent_group, d.description, d.created_at],
        ).map_err(|e| e.to_string())?;
        if let Some(prev) = old_name {
            if prev != d.name {
                self.conn.execute(
                    "UPDATE assets SET cns_domain = ?1 WHERE cns_domain = ?2",
                    params![d.name, prev],
                ).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    pub fn delete_cns_domain(&self, id: &str) -> Result<(String, usize), String> {
        let dom_name: String = self
            .conn
            .query_row("SELECT name FROM cns_domains WHERE id = ?1", params![id], |r| r.get(0))
            .map_err(|_| "Domain not found".to_string())?;
        let mut stmt = self.conn.prepare("SELECT id FROM assets WHERE cns_domain = ?1").map_err(|e| e.to_string())?;
        let affected: Vec<String> = stmt
            .query_map(params![dom_name], |r| r.get(0))
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        let now = Utc::now().to_rfc3339();
        for asset_id in &affected {
            self.conn.execute(
                "INSERT INTO orphan_review_queue (id, asset_id, reason, status, created_at) VALUES (?1,?2,?3,'Pending Review',?4)",
                params![Uuid::new_v4().to_string(), asset_id, format!("Domain '{}' deleted", dom_name), now],
            ).map_err(|e| e.to_string())?;
        }
        self.conn.execute(
            "UPDATE assets SET cns_domain = 'Unassigned (Orphaned)' WHERE cns_domain = ?1",
            params![dom_name],
        ).map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM cns_domains WHERE id = ?1", params![id]).map_err(|e| e.to_string())?;
        Ok((dom_name, affected.len()))
    }

    pub fn upsert_cns_location(&self, l: &CnsLocation) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO cns_locations (id, code, name, location_type, region, latitude, longitude, altitude_m, notes, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)
             ON CONFLICT(id) DO UPDATE SET code=excluded.code, name=excluded.name, location_type=excluded.location_type, region=excluded.region, latitude=excluded.latitude, longitude=excluded.longitude, altitude_m=excluded.altitude_m, notes=excluded.notes",
            params![l.id, l.code, l.name, l.location_type, l.region, l.latitude, l.longitude, l.altitude_m, l.notes, l.created_at],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_cns_location(&self, id: &str) -> Result<(String, usize), String> {
        let loc_code: String = self
            .conn
            .query_row("SELECT code FROM cns_locations WHERE id = ?1", params![id], |r| r.get(0))
            .map_err(|_| "Location not found".to_string())?;
        let mut stmt = self.conn.prepare("SELECT id, location_ids_json FROM assets").map_err(|e| e.to_string())?;
        let rows: Vec<(String, String)> = stmt
            .query_map([], |r| Ok((r.get(0)?, r.get(1)?)))
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        let now = Utc::now().to_rfc3339();
        let mut count = 0usize;
        for (asset_id, loc_json) in rows {
            let mut ids: Vec<String> = serde_json::from_str(&loc_json).unwrap_or_default();
            if ids.iter().any(|x| x == id) {
                ids.retain(|x| x != id);
                let next_json = serde_json::to_string(&ids).unwrap_or_else(|_| "[]".to_string());
                self.conn.execute(
                    "UPDATE assets SET location_ids_json = ?1 WHERE id = ?2",
                    params![next_json, asset_id],
                ).map_err(|e| e.to_string())?;
                self.conn.execute(
                    "INSERT INTO orphan_review_queue (id, asset_id, reason, status, created_at) VALUES (?1,?2,?3,'Pending Review',?4)",
                    params![Uuid::new_v4().to_string(), asset_id, format!("Location '{}' deleted", loc_code), now],
                ).map_err(|e| e.to_string())?;
                count += 1;
            }
        }
        self.conn.execute("DELETE FROM cns_locations WHERE id = ?1", params![id]).map_err(|e| e.to_string())?;
        Ok((loc_code, count))
    }

    pub fn delete_asset(&self, id: &str) -> Result<(), String> {
        self.conn.execute("DELETE FROM orphan_review_queue WHERE asset_id = ?1", params![id]).map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM assets WHERE id = ?1", params![id]).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn resolve_orphan_review(&self, id: &str) -> Result<(), String> {
        self.conn.execute(
            "UPDATE orphan_review_queue SET status = 'Resolved' WHERE id = ?1",
            params![id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_equipment_type(&self, eq: &EquipmentType) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO equipment_types (id, code, name, manufacturer, model, cns_domain, hardware_rev, software_version,
                design_authority, conformity_route, lifecycle_status, end_of_sale_date, end_of_support_date,
                spares_status, repair_status, lead_time_months, notes, created_at, updated_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19)
             ON CONFLICT(id) DO UPDATE SET
                code=excluded.code, name=excluded.name, manufacturer=excluded.manufacturer, model=excluded.model,
                cns_domain=excluded.cns_domain, hardware_rev=excluded.hardware_rev, software_version=excluded.software_version,
                design_authority=excluded.design_authority, conformity_route=excluded.conformity_route,
                lifecycle_status=excluded.lifecycle_status, end_of_sale_date=excluded.end_of_sale_date,
                end_of_support_date=excluded.end_of_support_date, spares_status=excluded.spares_status,
                repair_status=excluded.repair_status, lead_time_months=excluded.lead_time_months,
                notes=excluded.notes, updated_at=excluded.updated_at",
            params![
                eq.id, eq.code, eq.name, eq.manufacturer, eq.model, eq.cns_domain, eq.hardware_rev, eq.software_version,
                eq.design_authority, eq.conformity_route, eq.lifecycle_status, eq.end_of_sale_date, eq.end_of_support_date,
                eq.spares_status, eq.repair_status, eq.lead_time_months, eq.notes, eq.created_at, Utc::now().to_rfc3339()
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_equipment_type(&self, id: &str) -> Result<(), String> {
        self.conn.execute("UPDATE assets SET equipment_type_id = NULL WHERE equipment_type_id = ?1", params![id]).map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM equipment_types WHERE id = ?1", params![id]).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_asset(&self, item: &CnsAsset) -> Result<(), String> {
        let loc_json = serde_json::to_string(&item.location_ids).unwrap_or_else(|_| "[]".to_string());
        self.conn.execute(
            "INSERT INTO assets (id, code, name, description, hierarchy_level, cns_domain, parent_id, location, operational_function,
                manufacturer, model, hardware_rev, software_version, operational_criticality, redundancy, degraded_mode,
                operational_owner, engineering_owner, conformity_route, certificate_ref, design_authority,
                lifecycle_status, end_of_sale_date, end_of_support_date, spares_status, repair_status, lead_time_months,
                created_at, updated_at, location_ids_json, equipment_type_id)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?25,?26,?27,?28,?29,?30,?31)
             ON CONFLICT(id) DO UPDATE SET
                code=excluded.code, name=excluded.name, description=excluded.description, hierarchy_level=excluded.hierarchy_level,
                cns_domain=excluded.cns_domain, parent_id=excluded.parent_id, location=excluded.location, operational_function=excluded.operational_function,
                manufacturer=excluded.manufacturer, model=excluded.model, hardware_rev=excluded.hardware_rev, software_version=excluded.software_version,
                operational_criticality=excluded.operational_criticality, redundancy=excluded.redundancy, degraded_mode=excluded.degraded_mode,
                operational_owner=excluded.operational_owner, engineering_owner=excluded.engineering_owner, conformity_route=excluded.conformity_route,
                certificate_ref=excluded.certificate_ref, design_authority=excluded.design_authority, lifecycle_status=excluded.lifecycle_status,
                end_of_sale_date=excluded.end_of_sale_date, end_of_support_date=excluded.end_of_support_date, spares_status=excluded.spares_status,
                repair_status=excluded.repair_status, lead_time_months=excluded.lead_time_months, updated_at=excluded.updated_at, location_ids_json=excluded.location_ids_json,
                equipment_type_id=excluded.equipment_type_id",
            params![
                item.id, item.code, item.name, item.description, item.hierarchy_level, item.cns_domain, item.parent_id,
                item.location, item.operational_function, item.manufacturer, item.model, item.hardware_rev, item.software_version,
                item.operational_criticality, item.redundancy, item.degraded_mode, item.operational_owner, item.engineering_owner,
                item.conformity_route, item.certificate_ref, item.design_authority, item.lifecycle_status, item.end_of_sale_date,
                item.end_of_support_date, item.spares_status, item.repair_status, item.lead_time_months, item.created_at, Utc::now().to_rfc3339(), loc_json, item.equipment_type_id
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_dependency(&self, dep: &AssetDependency) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO asset_relationships (id, source_asset_id, target_asset_id, relationship_type, confirmed_by, notes, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7)
             ON CONFLICT(id) DO UPDATE SET relationship_type=excluded.relationship_type, confirmed_by=excluded.confirmed_by, notes=excluded.notes",
            params![dep.id, dep.source_asset_id, dep.target_asset_id, dep.relationship_type, dep.confirmed_by, dep.notes, dep.created_at],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_evidence(&self, ev: &EvidenceRecord) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO evidence (id, title, description, evidence_type, originating_org, pub_date, source_authority, verification_status, temporal_validity, sha256_hash, file_ref, extracted_text, reviewer, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)
             ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description, evidence_type=excluded.evidence_type, originating_org=excluded.originating_org, pub_date=excluded.pub_date, source_authority=excluded.source_authority, verification_status=excluded.verification_status, temporal_validity=excluded.temporal_validity, sha256_hash=excluded.sha256_hash, file_ref=excluded.file_ref, extracted_text=excluded.extracted_text, reviewer=excluded.reviewer",
            params![ev.id, ev.title, ev.description, ev.evidence_type, ev.originating_org, ev.pub_date, ev.source_authority, ev.verification_status, ev.temporal_validity, ev.sha256_hash, ev.file_ref, ev.extracted_text, ev.reviewer, ev.created_at],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_claim(&self, cl: &EvidenceClaim) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO evidence_claims (id, evidence_id, asset_id, claim_text, verified, created_at)
             VALUES (?1,?2,?3,?4,?5,?6)
             ON CONFLICT(id) DO UPDATE SET claim_text=excluded.claim_text, verified=excluded.verified, asset_id=excluded.asset_id",
            params![cl.id, cl.evidence_id, cl.asset_id, cl.claim_text, if cl.verified { 1 } else { 0 }, cl.created_at],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_assessment_by_id(&self, id: &str) -> Option<ObsolescenceAssessment> {
        self.conn.query_row(
            "SELECT id, asset_id, equipment_type_id, version, lifecycle_status, exposure_level, intervention_horizon, c_score, e_score, t_score, m_score, r_index, manufacturer_notes, maintainability_notes, operational_notes, safety_notes, security_notes, regulatory_notes, economic_notes, assessor, approval_state, content_hash, updated_at FROM assessments_v2 WHERE id = ?1",
            params![id],
            |r| {
                Ok(ObsolescenceAssessment {
                    id: r.get(0)?, asset_id: r.get(1)?, equipment_type_id: r.get(2)?, version: r.get(3)?, lifecycle_status: r.get(4)?,
                    exposure_level: r.get(5)?, intervention_horizon: r.get(6)?, c_score: r.get(7)?,
                    e_score: r.get(8)?, t_score: r.get(9)?, m_score: r.get(10)?, r_index: r.get(11)?,
                    manufacturer_notes: r.get(12)?, maintainability_notes: r.get(13)?, operational_notes: r.get(14)?,
                    safety_notes: r.get(15)?, security_notes: r.get(16)?, regulatory_notes: r.get(17)?,
                    economic_notes: r.get(18)?, assessor: r.get(19)?, approval_state: r.get(20)?,
                    content_hash: r.get(21)?, updated_at: r.get(22)?,
                })
            },
        ).ok()
    }

    pub fn upsert_assessment(&self, a: &ObsolescenceAssessment) -> Result<(), String> {
        if let Some(existing) = self.get_assessment_by_id(&a.id) {
            if existing.approval_state == "Approved" && a.approval_state != "Superseded" {
                return Err("Approved assessments are immutable. Create a new version (v+1) to amend.".to_string());
            }
        }
        let r_index = self.compute_r_index(a.c_score, a.e_score, a.t_score, a.m_score);
        self.conn.execute(
            "INSERT INTO assessments_v2 (id, asset_id, equipment_type_id, version, lifecycle_status, exposure_level, intervention_horizon, c_score, e_score, t_score, m_score, r_index, manufacturer_notes, maintainability_notes, operational_notes, safety_notes, security_notes, regulatory_notes, economic_notes, assessor, approval_state, content_hash, updated_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23)
             ON CONFLICT(id) DO UPDATE SET
                asset_id=excluded.asset_id, equipment_type_id=excluded.equipment_type_id,
                lifecycle_status=excluded.lifecycle_status, exposure_level=excluded.exposure_level, intervention_horizon=excluded.intervention_horizon,
                c_score=excluded.c_score, e_score=excluded.e_score, t_score=excluded.t_score, m_score=excluded.m_score, r_index=excluded.r_index,
                manufacturer_notes=excluded.manufacturer_notes, maintainability_notes=excluded.maintainability_notes, operational_notes=excluded.operational_notes,
                safety_notes=excluded.safety_notes, security_notes=excluded.security_notes, regulatory_notes=excluded.regulatory_notes, economic_notes=excluded.economic_notes,
                assessor=excluded.assessor, approval_state=excluded.approval_state, content_hash=excluded.content_hash, updated_at=excluded.updated_at",
            params![a.id, a.asset_id, a.equipment_type_id, a.version, a.lifecycle_status, a.exposure_level, a.intervention_horizon, a.c_score, a.e_score, a.t_score, a.m_score, r_index, a.manufacturer_notes, a.maintainability_notes, a.operational_notes, a.safety_notes, a.security_notes, a.regulatory_notes, a.economic_notes, a.assessor, a.approval_state, a.content_hash, Utc::now().to_rfc3339()],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_consideration(&self, c: &ConsiderationItem) -> Result<(), String> {
        let eq_json = serde_json::to_string(&c.equipment_type_ids).unwrap_or_else(|_| "[]".to_string());
        self.conn.execute(
            "INSERT INTO considerations (id, asset_id, equipment_type_ids_json, domain, consideration_type, description, consequence, controls, owner, status, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)
             ON CONFLICT(id) DO UPDATE SET asset_id=excluded.asset_id, equipment_type_ids_json=excluded.equipment_type_ids_json, domain=excluded.domain, consideration_type=excluded.consideration_type, description=excluded.description, consequence=excluded.consequence, controls=excluded.controls, owner=excluded.owner, status=excluded.status",
            params![c.id, c.asset_id, eq_json, c.domain, c.consideration_type, c.description, c.consequence, c.controls, c.owner, c.status, c.created_at],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_resolution_option(&self, o: &ResolutionOption) -> Result<(), String> {
        let eq_json = serde_json::to_string(&o.equipment_type_ids).unwrap_or_else(|_| "[]".to_string());
        let imp_json = serde_json::to_string(&o.impacted_asset_ids).unwrap_or_else(|_| "[]".to_string());
        self.conn.execute(
            "INSERT INTO resolution_options_v3 (id, asset_id, equipment_type_ids_json, impacted_asset_ids_json, title, strategy_type, description, design_auth_implications, regulatory_implications, safety_requirements, cybersecurity_implications,
                continued_support_cost, maintenance_cost, spare_parts_cost, mitigation_cost, replacement_cost, transition_cost, training_cost, decommissioning_cost, residual_support_cost,
                duration_months, residual_exposure, criteria_scores_json, pros, cons, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?25,?26)
             ON CONFLICT(id) DO UPDATE SET
                asset_id=excluded.asset_id, equipment_type_ids_json=excluded.equipment_type_ids_json, impacted_asset_ids_json=excluded.impacted_asset_ids_json,
                title=excluded.title, strategy_type=excluded.strategy_type, description=excluded.description,
                design_auth_implications=excluded.design_auth_implications, regulatory_implications=excluded.regulatory_implications,
                safety_requirements=excluded.safety_requirements, cybersecurity_implications=excluded.cybersecurity_implications,
                continued_support_cost=excluded.continued_support_cost, maintenance_cost=excluded.maintenance_cost, spare_parts_cost=excluded.spare_parts_cost,
                mitigation_cost=excluded.mitigation_cost, replacement_cost=excluded.replacement_cost, transition_cost=excluded.transition_cost,
                training_cost=excluded.training_cost, decommissioning_cost=excluded.decommissioning_cost, residual_support_cost=excluded.residual_support_cost,
                duration_months=excluded.duration_months, residual_exposure=excluded.residual_exposure, criteria_scores_json=excluded.criteria_scores_json,
                pros=excluded.pros, cons=excluded.cons",
            params![
                o.id, o.asset_id, eq_json, imp_json, o.title, o.strategy_type, o.description, o.design_auth_implications, o.regulatory_implications,
                o.safety_requirements, o.cybersecurity_implications, o.continued_support_cost, o.maintenance_cost, o.spare_parts_cost,
                o.mitigation_cost, o.replacement_cost, o.transition_cost, o.training_cost, o.decommissioning_cost, o.residual_support_cost,
                o.duration_months, o.residual_exposure, o.criteria_scores_json, o.pros, o.cons, o.created_at
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_decision(&self, d: &GovernanceDecision) -> Result<(), String> {
        let eq_json = serde_json::to_string(&d.equipment_type_ids).unwrap_or_else(|_| "[]".to_string());
        let imp_json = serde_json::to_string(&d.impacted_asset_ids).unwrap_or_else(|_| "[]".to_string());
        self.conn.execute(
            "INSERT INTO decisions_v2 (id, title, asset_id, equipment_type_ids_json, impacted_asset_ids_json, owner, approver_role, decision_required, options_summary, constraints_assumptions, selected_decision, rationale, dissenting_views, residual_exposure, conditions, status, signed_by, signed_at, seal_hash, pinned_refs_json, updated_at, funding_approved_by, funding_approved_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23)
             ON CONFLICT(id) DO UPDATE SET
                title=excluded.title, asset_id=excluded.asset_id, equipment_type_ids_json=excluded.equipment_type_ids_json, impacted_asset_ids_json=excluded.impacted_asset_ids_json,
                owner=excluded.owner, approver_role=excluded.approver_role,
                decision_required=excluded.decision_required, options_summary=excluded.options_summary, constraints_assumptions=excluded.constraints_assumptions,
                selected_decision=excluded.selected_decision, rationale=excluded.rationale, dissenting_views=excluded.dissenting_views,
                residual_exposure=excluded.residual_exposure, conditions=excluded.conditions, status=excluded.status,
                signed_by=excluded.signed_by, signed_at=excluded.signed_at, seal_hash=excluded.seal_hash, pinned_refs_json=excluded.pinned_refs_json, updated_at=excluded.updated_at,
                funding_approved_by=excluded.funding_approved_by, funding_approved_at=excluded.funding_approved_at",
            params![
                d.id, d.title, d.asset_id, eq_json, imp_json, d.owner, d.approver_role, d.decision_required, d.options_summary, d.constraints_assumptions,
                d.selected_decision, d.rationale, d.dissenting_views, d.residual_exposure, d.conditions, d.status,
                d.signed_by, d.signed_at, d.seal_hash, d.pinned_refs_json, Utc::now().to_rfc3339(), d.funding_approved_by, d.funding_approved_at
            ],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn insert_triggered_review_if_absent(
        &self,
        trigger_reason: &str,
        review_type: &str,
        target_type: &str,
        target_id: &str,
        target_label: &str,
    ) -> Result<(), String> {
        let existing: i64 = self
            .conn
            .query_row(
                "SELECT COUNT(*) FROM triggered_reviews WHERE target_type = ?1 AND target_id = ?2 AND review_type = ?3 AND status = 'Pending'",
                params![target_type, target_id, review_type],
                |r| r.get(0),
            )
            .unwrap_or(0);
        if existing == 0 {
            self.conn.execute(
                "INSERT INTO triggered_reviews (id, trigger_reason, review_type, target_type, target_id, target_label, status, reviewed_by, review_notes, verified_record_present, completed_at, created_at)
                 VALUES (?1,?2,?3,?4,?5,?6,'Pending','','',0,NULL,?7)",
                params![
                    Uuid::new_v4().to_string(),
                    trigger_reason,
                    review_type,
                    target_type,
                    target_id,
                    target_label,
                    Utc::now().to_rfc3339()
                ],
            ).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn verify_record_present(&self, target_type: &str, target_id: &str) -> bool {
        let count: i64 = match target_type {
            "equipment_type" => self.conn.query_row("SELECT COUNT(*) FROM equipment_types WHERE id = ?1", params![target_id], |r| r.get(0)).unwrap_or(0),
            "asset" => self.conn.query_row("SELECT COUNT(*) FROM assets WHERE id = ?1", params![target_id], |r| r.get(0)).unwrap_or(0),
            "assessment" => self.conn.query_row("SELECT COUNT(*) FROM assessments_v2 WHERE id = ?1", params![target_id], |r| r.get(0)).unwrap_or(0),
            "decision" => self.conn.query_row("SELECT COUNT(*) FROM decisions_v2 WHERE id = ?1", params![target_id], |r| r.get(0)).unwrap_or(0),
            "action" => self.conn.query_row("SELECT COUNT(*) FROM actions WHERE id = ?1", params![target_id], |r| r.get(0)).unwrap_or(0),
            "reg_source" => self.conn.query_row("SELECT COUNT(*) FROM regulatory_sources WHERE id = ?1", params![target_id], |r| r.get(0)).unwrap_or(0),
            "omp" => 1,
            _ => 0,
        };
        count > 0
    }

    pub fn complete_triggered_review(
        &self,
        id: &str,
        reviewed_by: &str,
        review_notes: &str,
    ) -> Result<bool, String> {
        let (target_type, target_id): (String, String) = self
            .conn
            .query_row(
                "SELECT target_type, target_id FROM triggered_reviews WHERE id = ?1",
                params![id],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .map_err(|_| "Triggered review not found".to_string())?;
        let present = self.verify_record_present(&target_type, &target_id);
        if !present {
            return Err(format!(
                "Cannot complete review: target record ({}:{}) is missing from the database.",
                target_type, target_id
            ));
        }
        self.conn.execute(
            "UPDATE triggered_reviews SET status = 'Completed', reviewed_by = ?1, review_notes = ?2, verified_record_present = 1, completed_at = ?3 WHERE id = ?4",
            params![reviewed_by, review_notes, Utc::now().to_rfc3339(), id],
        ).map_err(|e| e.to_string())?;
        Ok(true)
    }

    pub fn get_omp_policy(&self) -> OmpPolicy {
        OmpPolicy {
            cadence_months: self.get_setting("omp_cadence_months").and_then(|v| v.parse().ok()).unwrap_or(12),
            scope: self.get_setting("omp_scope").unwrap_or_else(|| "All Safety-Critical & Mission-Critical CNS Infrastructure".to_string()),
            owner: self.get_setting("omp_owner").unwrap_or_else(|| "Obsolescence Manager".to_string()),
            last_reviewed: self.get_setting("omp_last_reviewed").unwrap_or_else(|| "2026-12-01".to_string()),
        }
    }

    pub fn save_omp_policy(&self, p: &OmpPolicy) -> Result<(), String> {
        self.set_setting("omp_cadence_months", &p.cadence_months.to_string())?;
        self.set_setting("omp_scope", &p.scope)?;
        self.set_setting("omp_owner", &p.owner)?;
        self.set_setting("omp_last_reviewed", &p.last_reviewed)?;
        Ok(())
    }

    pub fn upsert_action(&self, a: &InterventionAction) -> Result<(), String> {
        let eq_json = serde_json::to_string(&a.equipment_type_ids).unwrap_or_else(|_| "[]".to_string());
        self.conn.execute(
            "INSERT INTO actions (id, decision_id, asset_id, equipment_type_ids_json, description, responsible_person, due_date, budget_k, status, verification_evidence, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)
             ON CONFLICT(id) DO UPDATE SET equipment_type_ids_json=excluded.equipment_type_ids_json, description=excluded.description, responsible_person=excluded.responsible_person, due_date=excluded.due_date, budget_k=excluded.budget_k, status=excluded.status, verification_evidence=excluded.verification_evidence",
            params![a.id, a.decision_id, a.asset_id, eq_json, a.description, a.responsible_person, a.due_date, a.budget_k, a.status, a.verification_evidence, a.created_at],
        ).map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM action_asset_deployments WHERE action_id = ?1", params![a.id]).map_err(|e| e.to_string())?;
        for dep in &a.deployments {
            self.conn.execute(
                "INSERT INTO action_asset_deployments (id, action_id, asset_id, status, verified_by, verified_at, verification_evidence)
                 VALUES (?1,?2,?3,?4,?5,?6,?7)",
                params![dep.id, a.id, dep.asset_id, dep.status, dep.verified_by, dep.verified_at, dep.verification_evidence],
            ).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn upsert_methodology(&self, m: &MethodologyVersion) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO methodologies (id, reference, edition, application, criteria_json, internal_guidance, version_num, updated_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8)
             ON CONFLICT(id) DO UPDATE SET edition=excluded.edition, application=excluded.application, criteria_json=excluded.criteria_json, internal_guidance=excluded.internal_guidance, version_num=excluded.version_num, updated_at=excluded.updated_at",
            params![m.id, m.reference, m.edition, m.application, m.criteria_json, m.internal_guidance, m.version_num, Utc::now().to_rfc3339()],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_reg_source(&self, r: &RegulatorySource) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO regulatory_sources (id, citation, title, category, version_date, scope_summary, version_num, updated_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8)
             ON CONFLICT(id) DO UPDATE SET title=excluded.title, category=excluded.category, version_date=excluded.version_date, scope_summary=excluded.scope_summary, version_num=excluded.version_num, updated_at=excluded.updated_at",
            params![r.id, r.citation, r.title, r.category, r.version_date, r.scope_summary, r.version_num, Utc::now().to_rfc3339()],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn insert_reg_update(&self, u: &RegUpdateQueueItem) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO reg_update_queue (id, reg_source_id, proposed_change, source_ref, status, reviewed_by, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7)",
            params![u.id, u.reg_source_id, u.proposed_change, u.source_ref, u.status, u.reviewed_by, u.created_at],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn update_reg_update_status(&self, id: &str, status: &str, reviewed_by: &str) -> Result<(), String> {
        self.conn.execute(
            "UPDATE reg_update_queue SET status=?1, reviewed_by=?2 WHERE id=?3",
            params![status, reviewed_by, id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn upsert_reg_applicability(&self, r: &RegulatoryApplicability) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO regulatory_applicability (id, reg_source_id, article_ref, asset_id, responsible_function, status, notes, updated_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8)
             ON CONFLICT(id) DO UPDATE SET status=excluded.status, notes=excluded.notes, responsible_function=excluded.responsible_function, updated_at=excluded.updated_at",
            params![r.id, r.reg_source_id, r.article_ref, r.asset_id, r.responsible_function, r.status, r.notes, Utc::now().to_rfc3339()],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn insert_ai_observations(&self, items: &[AiObservation]) -> Result<(), String> {
        for o in items {
            self.conn.execute(
                "INSERT INTO ai_observations (id, mode, target_asset_id, observation, why_it_matters, relevant_record, unknown_gap, question, suggested_investigation, potential_impact, disposition, disposition_rationale, model_used, created_at)
                 VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)",
                params![o.id, o.mode, o.target_asset_id, o.observation, o.why_it_matters, o.relevant_record, o.unknown_gap, o.question, o.suggested_investigation, o.potential_impact, o.disposition, o.disposition_rationale, o.model_used, o.created_at],
            ).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn update_ai_disposition(&self, id: &str, disposition: &str, rationale: &str) -> Result<(), String> {
        self.conn.execute(
            "UPDATE ai_observations SET disposition = ?1, disposition_rationale = ?2 WHERE id = ?3",
            params![disposition, rationale, id],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_ai_observation(&self, id: &str) -> Result<(), String> {
        self.conn
            .execute("DELETE FROM ai_observations WHERE id = ?1", params![id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn clear_ai_observations(&self) -> Result<(), String> {
        self.conn
            .execute("DELETE FROM ai_observations", [])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_setting(&self, key: &str) -> Option<String> {
        self.conn.query_row("SELECT value FROM app_settings WHERE key = ?1", params![key], |r| r.get(0)).ok()
    }

    pub fn set_setting(&self, key: &str, value: &str) -> Result<(), String> {
        self.conn.execute(
            "INSERT INTO app_settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            params![key, value],
        ).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn get_app_settings(&self, has_gemini_key: bool) -> AppSettings {
        AppSettings {
            provider: self.get_setting("provider").unwrap_or_else(|| "gemini".to_string()),
            gemini_model: self.get_setting("gemini_model").unwrap_or_else(|| "gemini-4-hydrogen".to_string()),
            lm_studio_url: self.get_setting("lm_studio_url").unwrap_or_else(|| "http://localhost:1234".to_string()),
            lm_studio_model: self.get_setting("lm_studio_model").unwrap_or_else(|| "local-model".to_string()),
            strict_offline: self.get_setting("strict_offline").map(|v| v == "true").unwrap_or(false),
            active_role: self.get_setting("active_role").unwrap_or_else(|| "CNS engineer".to_string()),
            has_gemini_key,
        }
    }
}

fn tokenize(text: &str) -> Vec<String> {
    text.to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|s| s.len() >= 2)
        .map(|s| s.to_string())
        .collect()
}
