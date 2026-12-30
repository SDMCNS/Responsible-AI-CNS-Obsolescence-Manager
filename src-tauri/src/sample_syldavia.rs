use crate::db::Database;
use crate::models::{
    ActionAssetDeployment, AssetDependency, CnsAsset, CnsLocation, ConsiderationItem,
    EquipmentType, EvidenceClaim, EvidenceRecord, GovernanceDecision, InterventionAction,
    MeetingMinute, ObsolescenceAssessment, RegulatoryApplicability, ResolutionOption,
};
use crate::orchestrator;
use chrono::Utc;
use uuid::Uuid;

fn make_asset(
    code: &str,
    name: &str,
    level: &str,
    domain: &str,
    parent_id: Option<String>,
    location_ids: Vec<String>,
    location_label: &str,
    mfg: &str,
    model: &str,
    crit: &str,
    da: &str,
    lifecycle: &str,
    eos: &str,
    lead: i32,
) -> CnsAsset {
    let now = Utc::now().to_rfc3339();
    CnsAsset {
        id: Uuid::new_v4().to_string(),
        code: code.to_string(),
        name: name.to_string(),
        description: format!("{} ({} {})", name, mfg, model),
        hierarchy_level: level.to_string(),
        cns_domain: domain.to_string(),
        equipment_type_id: None,
        parent_id,
        location_ids,
        location: location_label.to_string(),
        operational_function: format!("{} operational service", domain),
        manufacturer: mfg.to_string(),
        model: model.to_string(),
        hardware_rev: "Rev B".to_string(),
        software_version: "4.2.1".to_string(),
        operational_criticality: crit.to_string(),
        redundancy: "Dual-channel hot standby".to_string(),
        degraded_mode: "Adjacent sector / fallback routing".to_string(),
        operational_owner: "SANS Operations".to_string(),
        engineering_owner: "SANS CNS Engineering".to_string(),
        conformity_route: "EU 2023/1768 SoC".to_string(),
        certificate_ref: format!("SANS-CERT-{}", code),
        design_authority: da.to_string(),
        lifecycle_status: lifecycle.to_string(),
        end_of_sale_date: "".to_string(),
        end_of_support_date: eos.to_string(),
        spares_status: "Central spares pool tracked".to_string(),
        repair_status: "OEM / 3rd-party depot".to_string(),
        lead_time_months: lead,
        created_at: now.clone(),
        updated_at: now,
    }
}

pub fn seed_syldavia_portfolio(db: &Database) -> Result<(), String> {
    let now = Utc::now().to_rfc3339();

    // 1. Locations: 3 ACCs, 3 Adjacent FIRs, 6 Airports, 9 Radar Sites, 6 Main A/G, 3 Fallback A/G
    let mut loc_ids: std::collections::HashMap<String, String> = std::collections::HashMap::new();
    let mut loc_idx: f64 = 0.0;
    let mut add_loc = |code: &str, name: &str, ltype: &str, region: &str| -> Result<String, String> {
        let id = Uuid::new_v4().to_string();
        loc_idx += 1.0;
        let lat = 43.2 + (loc_idx * 0.14) % 2.4;
        let lon = 15.8 + (loc_idx * 0.21) % 3.1;
        let alt = if ltype == "Radar Site" { 420.0 + (loc_idx * 45.0) % 600.0 } else { 35.0 + (loc_idx * 18.0) % 240.0 };
        db.upsert_cns_location(&CnsLocation {
            id: id.clone(),
            code: code.to_string(),
            name: name.to_string(),
            location_type: ltype.to_string(),
            region: region.to_string(),
            latitude: Some((lat * 10000.0).round() / 10000.0),
            longitude: Some((lon * 10000.0).round() / 10000.0),
            altitude_m: Some(alt.round()),
            notes: "Syldavian Air Navigation Services (SANS)".to_string(),
            created_at: now.clone(),
        })?;
        loc_ids.insert(code.to_string(), id.clone());
        Ok(id)
    };

    // 3 Control Centres
    let acc_klow = add_loc("ACC-KLOW", "Klow Area Control Centre", "Control Centre", "Syldavia Central")?;
    let acc_zile = add_loc("ACC-ZILE", "Zileheroum Approach & En-Route ACC", "Control Centre", "Syldavia North")?;
    let acc_drag = add_loc("ACC-DRAG", "Dbragov Coastal Oceanic ACC", "Control Centre", "Syldavia Coast")?;

    // 3 Adjacent FIRs
    let fir_bord = add_loc("FIR-BORD", "Borduria FIR (Szohôd ACC)", "Adjacent FIR", "Borduria")?;
    let fir_pold = add_loc("FIR-POLD", "Poldavia FIR (Poldavia ACC)", "Adjacent FIR", "Poldavia")?;
    let fir_atlw = add_loc("FIR-ATLW", "Khemed / West Coastal Oceanic FIR", "Adjacent FIR", "Atlantic Coast")?;

    // 6 Airports
    let apt_codes = [
        ("APT-KLO", "Klow International Airport (LYKL)"),
        ("APT-ZIL", "Zileheroum Airport (LYZL)"),
        ("APT-DRG", "Dbragov Coastal Port Airport (LYDR)"),
        ("APT-KRN", "Kranjgrad Regional Airport (LYKR)"),
        ("APT-NDP", "Niedorp-on-Sea Airport (LYND)"),
        ("APT-TST", "Teschnitz Mountain Airport (LYTS)"),
    ];
    let mut apt_locs = Vec::new();
    for (c, n) in apt_codes {
        apt_locs.push((c, n, add_loc(c, n, "Airport", "Syldavia")?));
    }

    // 9 Radar Sites
    let mut rad_locs = Vec::new();
    for i in 1..=9 {
        let c = format!("SITE-RAD-0{}", i);
        let n = format!("Radar Head 0{} ({})", i, if i <= 3 { "Coastal" } else if i <= 6 { "Central" } else { "Highland" });
        rad_locs.push((c.clone(), add_loc(&c, &n, "Radar Site", "Syldavia")?));
    }

    // 6 Main A/G + 3 Fallback A/G Sites
    let mut ag_main_locs = Vec::new();
    for i in 1..=6 {
        let c = format!("SITE-AGC-0{}", i);
        let n = format!("Main Air-Ground Radio Site 0{}", i);
        ag_main_locs.push((c.clone(), add_loc(&c, &n, "Main A/G Site", "Syldavia")?));
    }
    let mut ag_fb_locs = Vec::new();
    for i in 1..=3 {
        let c = format!("SITE-AGF-0{}", i);
        let n = format!("Fallback Air-Ground Radio Site 0{}", i);
        ag_fb_locs.push((c.clone(), add_loc(&c, &n, "Fallback A/G Site", "Syldavia")?));
    }

    // 2. Shared Supporting Infrastructure & Networks (Common-Mode Dependencies)
    let rtos = make_asset(
        "INF-RTOS-01",
        "Legacy VxWorks 5.5 & BC635PCI Timing Platform",
        "External Dependency",
        "Supporting Infrastructure",
        None,
        vec![acc_klow.clone(), acc_zile.clone(), acc_drag.clone()],
        "ACC-KLOW, ACC-ZILE, ACC-DRAG",
        "Wind River / Symmetricom",
        "VxWorks 5.5 / BC635PCI",
        "Safety-Critical",
        "OEM Legacy",
        "Unsupported and increasingly unmaintainable",
        "2023-06-30",
        18,
    );
    db.upsert_asset(&rtos)?;

    let wan = make_asset(
        "NET-MPLS-01",
        "Syldavia National SDH/MPLS CNS Backbone",
        "Equipment System",
        "Networks",
        None,
        vec![acc_klow.clone(), acc_zile.clone(), acc_drag.clone()],
        "All 3 ACCs",
        "Nokia / Siemens Legacy",
        "hiT 7060 SDH + MPLS",
        "Safety-Critical",
        "Nokia Networks",
        "End of support announced",
        "2027-09-30",
        16,
    );
    db.upsert_asset(&wan)?;

    // 3. 3 Control Centres (G/G Comms VCS + Data Comms AMHS/OLDI)
    let mut acc_vcs_ids = Vec::new();
    for (idx, (code, loc_id)) in [("KLOW", &acc_klow), ("ZILE", &acc_zile), ("DRAG", &acc_drag)].iter().enumerate() {
        let vcs = make_asset(
            &format!("GG-VCS-{}", code),
            &format!("{} Voice Communication Switch (VCS)", code),
            "Equipment System",
            "Ground-Ground Comms",
            None,
            vec![(*loc_id).clone()],
            code,
            "Frequentis",
            if idx == 2 { "VCS 3020X Rel 4" } else { "VCS 3020X Rel 5" },
            "Safety-Critical",
            "Frequentis AG (DPO-009)",
            if idx == 2 { "End of support announced" } else { "Support at risk" },
            if idx == 2 { "2027-06-30" } else { "2029-12-31" },
            14,
        );
        db.upsert_asset(&vcs)?;
        acc_vcs_ids.push(vcs.id.clone());

        let amhs = make_asset(
            &format!("DATA-AMHS-{}", code),
            &format!("{} AMHS / OLDI Message & Flight Data Gateway", code),
            "Equipment System",
            "Data Comms",
            None,
            vec![(*loc_id).clone()],
            code,
            "Comsoft Solutions",
            "AIDA-NG",
            "Mission-Critical",
            "Frequentis Comsoft",
            "Supported",
            "2033-12-31",
            10,
        );
        db.upsert_asset(&amhs)?;

        db.upsert_dependency(&AssetDependency {
            id: Uuid::new_v4().to_string(),
            source_asset_id: vcs.id.clone(),
            target_asset_id: wan.id.clone(),
            relationship_type: "Depends on".to_string(),
            confirmed_by: "SANS Networks".to_string(),
            notes: "Inter-centre G/G VoIP/TDM trunks traverse SDH/MPLS backbone.".to_string(),
            created_at: now.clone(),
        })?;
    }

    // 4. 3 Adjacent FIR Inter-Centre Connectivity Gateways
    for (fir_code, fir_name, loc_id, linked_acc_id, status) in [
        ("FIR-BORD-LINK", "Borduria FIR (Szohôd) OLDI/FMTP & MFC Trunk", &fir_bord, &acc_zile, "Unsupported but maintainable"),
        ("FIR-POLD-LINK", "Poldavia FIR AIDC/OLDI & VoIP Gateway", &fir_pold, &acc_klow, "Support at risk"),
        ("FIR-ATLW-LINK", "Khemed Oceanic Satcom/HF & AMHS Inter-Centre Link", &fir_atlw, &acc_drag, "End of sale announced"),
    ] {
        let link = make_asset(
            fir_code,
            fir_name,
            "External Dependency",
            "Data Comms",
            None,
            vec![loc_id.clone(), linked_acc_id.clone()],
            fir_code,
            "Indra / SITA",
            "OLDI-X25 / IP Gateway",
            "Mission-Critical",
            "Joint ANSP Bilateral",
            status,
            "2028-03-31",
            12,
        );
        db.upsert_asset(&link)?;
        db.upsert_dependency(&AssetDependency {
            id: Uuid::new_v4().to_string(),
            source_asset_id: link.id.clone(),
            target_asset_id: wan.id.clone(),
            relationship_type: "Interfaces with".to_string(),
            confirmed_by: "SANS Data Comms".to_string(),
            notes: "Cross-border coordination link.".to_string(),
            created_at: now.clone(),
        })?;
    }

    // 5. 9 Radars (Main Radar + Sub-Part Plot Extractor / Transmitter)
    let mut first_psr_id = String::new();
    for i in 1..=9 {
        let (site_code, site_loc) = &rad_locs[i - 1];
        let (mfg, model, status, eos) = if i <= 3 {
            ("Thales ATM", "STAR 2000 / RSM 970S", "End of support announced", "2027-12-31")
        } else if i <= 6 {
            ("Indra", "Lanza-T Mode-S", "Support at risk", "2030-06-30")
        } else {
            ("Leonardo", "ATCR-33S / SIR-S", "Supported", "2034-12-31")
        };
        let rad = make_asset(
            &format!("RAD-0{}", i),
            &format!("Syldavia Radar 0{} ({})", i, model),
            "Equipment System",
            "Surveillance",
            None,
            vec![site_loc.clone(), if i <= 3 { acc_drag.clone() } else if i <= 6 { acc_klow.clone() } else { acc_zile.clone() }],
            site_code,
            mfg,
            model,
            "Safety-Critical",
            mfg,
            status,
            eos,
            24,
        );
        db.upsert_asset(&rad)?;
        if i == 1 {
            first_psr_id = rad.id.clone();
        }

        // Sub-part: Plot Extractor / Signal Processor
        let sub = make_asset(
            &format!("RAD-0{}-PE", i),
            &format!("Radar 0{} Plot Extractor & Timing Sub-Unit", i),
            "Component",
            "Surveillance",
            Some(rad.id.clone()),
            vec![site_loc.clone()],
            site_code,
            mfg,
            if i <= 3 { "VxWorks 5.5 Extractor" } else { "FPGA DSP Card" },
            "Safety-Critical",
            mfg,
            if i <= 3 { "Unsupported and increasingly unmaintainable" } else { status },
            eos,
            18,
        );
        db.upsert_asset(&sub)?;

        if i <= 4 {
            db.upsert_dependency(&AssetDependency {
                id: Uuid::new_v4().to_string(),
                source_asset_id: sub.id.clone(),
                target_asset_id: rtos.id.clone(),
                relationship_type: "Depends on".to_string(),
                confirmed_by: "Surveillance Engineering".to_string(),
                notes: "Shares VxWorks 5.5 / BC635PCI timing card.".to_string(),
                created_at: now.clone(),
            })?;
        }
    }

    // 6. 6 Main A/G Sites + 3 Fallback A/G Sites + 18 VHF/UHF Airband Frequencies (Sub-Parts)
    let freqs = [
        "118.100 MHz (Klow TWR)", "118.750 MHz (Klow APP)", "119.325 MHz (Zile TWR)",
        "120.400 MHz (Zile APP)", "121.500 MHz (Guard Emerg)", "121.900 MHz (Klow GND)",
        "123.700 MHz (Dbragov TWR)", "124.225 MHz (Coastal ACC W)", "125.600 MHz (Central ACC)",
        "126.850 MHz (North ACC)", "127.400 MHz (Kranjgrad AFIS)", "128.150 MHz (Niedorp TWR)",
        "129.900 MHz (Teschnitz AFIS)", "131.250 MHz (Highland ACC)", "132.450 MHz (Upper UIR E)",
        "133.600 MHz (Upper UIR W)", "134.800 MHz (ATIS Klow)", "135.850 MHz (VOLMET Syldavia)",
    ];

    let mut site_assets: Vec<(String, String, String)> = Vec::new();
    for (i, (sc, sl)) in ag_main_locs.iter().enumerate() {
        let ag = make_asset(
            &format!("AGC-0{}", i + 1),
            &format!("Main Air-Ground Radio Site 0{}", i + 1),
            "Equipment System",
            "Air-Ground Comms",
            None,
            vec![sl.clone()],
            sc,
            "Rohde & Schwarz",
            if i < 2 { "Series 4200 Mk1 (Update in progress)" } else { "Series 4200 Mk2 IP" },
            "Safety-Critical",
            "Rohde & Schwarz",
            if i < 2 { "End of support announced" } else { "Supported" },
            if i < 2 { "2028-06-30" } else { "2034-12-31" },
            12,
        );
        db.upsert_asset(&ag)?;
        site_assets.push((ag.id.clone(), sl.clone(), sc.clone()));
    }
    for (i, (sc, sl)) in ag_fb_locs.iter().enumerate() {
        let fb = make_asset(
            &format!("AGF-0{}", i + 1),
            &format!("Fallback Air-Ground Emergency Site 0{}", i + 1),
            "Equipment System",
            "Air-Ground Comms",
            None,
            vec![sl.clone()],
            sc,
            "Park Air / Jotron",
            "T6 / TR-7750",
            "Safety-Critical",
            "Park Air Systems",
            "Support at risk",
            "2029-12-31",
            14,
        );
        db.upsert_asset(&fb)?;
        site_assets.push((fb.id.clone(), sl.clone(), sc.clone()));
    }

    for (idx, freq_label) in freqs.iter().enumerate() {
        let (parent_asset_id, loc_id, site_code) = &site_assets[idx % site_assets.len()];
        let (mfg, model, status, eos) = if idx < 6 {
            ("Rohde & Schwarz", "Series 4200 Mk1 8.33 kHz", "End of support announced", "2028-06-30")
        } else if idx < 12 {
            ("Park Air", "T6 8.33 kHz Transceiver", "Support at risk", "2029-12-31")
        } else {
            ("Jotron", "TR-7750 8.33 kHz Transceiver", "Supported", "2034-12-31")
        };
        let ch = make_asset(
            &format!("FREQ-{:02}", idx + 1),
            &format!("Airband Channel {}", freq_label),
            "Equipment Unit",
            "Air-Ground Comms",
            Some(parent_asset_id.clone()),
            vec![loc_id.clone()],
            site_code,
            mfg,
            model,
            "Safety-Critical",
            mfg,
            status,
            eos,
            8,
        );
        db.upsert_asset(&ch)?;
    }

    // 7. 6 Airports with VOR/DME and ILS systems (+ sub-parts)
    for (idx, (code, apt_name, loc_id)) in apt_locs.iter().enumerate() {
        let vor = make_asset(
            &format!("NAV-VOR-{}", &code[4..]),
            &format!("{} VOR / DME", apt_name),
            "Equipment System",
            "Navigation",
            None,
            vec![loc_id.clone()],
            code,
            if idx >= 4 { "Wilcox Legacy" } else { "Thales ATM" },
            if idx >= 4 { "CVOR 580B (Migrating to DVOR 432)" } else { "DVOR 432 / DME 415" },
            "Safety-Critical",
            if idx >= 4 { "Wilcox Legacy / SANS" } else { "Thales ATM" },
            if idx >= 4 { "End of support announced" } else { "Supported" },
            if idx >= 4 { "2027-12-31" } else { "2034-12-31" },
            16,
        );
        db.upsert_asset(&vor)?;

        let ils = make_asset(
            &format!("NAV-ILS-{}", &code[4..]),
            &format!("{} ILS Localizer & Glide Path", apt_name),
            "Equipment System",
            "Navigation",
            None,
            vec![loc_id.clone()],
            code,
            if idx == 5 { "Wilcox Legacy" } else { "Indra Normarc" },
            if idx == 5 { "Mark 10 ILS" } else { "NM 7000B" },
            "Safety-Critical",
            if idx == 5 { "No active OEM DA" } else { "Indra Navia" },
            if idx == 5 { "No viable support or replacement route" } else { "Supported" },
            if idx == 5 { "2024-12-31" } else { "2035-12-31" },
            18,
        );
        db.upsert_asset(&ils)?;
    }

    // Evidence, Assessment, Consideration, Option, Decision, Action, Reg, Minutes
    let ev1_id = Uuid::new_v4().to_string();
    db.upsert_evidence(&EvidenceRecord {
        id: ev1_id.clone(),
        title: "Thales STAR 2000 / RSM 970S End-of-Support Bulletin (Syldavia Radars 01-03)".to_string(),
        description: "Official OEM lifecycle notice confirming depot repair ends 2027-12-31.".to_string(),
        evidence_type: "End-of-support notification".to_string(),
        originating_org: "Thales ATM".to_string(),
        pub_date: "2025-11-14".to_string(),
        source_authority: "Primary / authoritative".to_string(),
        verification_status: "Verified".to_string(),
        temporal_validity: "Current".to_string(),
        sha256_hash: orchestrator::compute_sha256_str("SYLDAVIA-THALES-EOS-2025"),
        file_ref: "thales_eos_syldavia.pdf".to_string(),
        extracted_text: "Depot repair for RAD-01, RAD-02, RAD-03 ceases 2027-12-31.".to_string(),
        reviewer: "SANS Surveillance Eng".to_string(),
        created_at: now.clone(),
    })?;
    db.upsert_claim(&EvidenceClaim {
        id: Uuid::new_v4().to_string(),
        evidence_id: ev1_id,
        asset_id: Some(first_psr_id.clone()),
        claim_text: "OEM depot repair for coastal radars RAD-01..03 ceases 2027-12-31.".to_string(),
        verified: true,
        created_at: now.clone(),
    })?;

    // Group deployed assets by (manufacturer, model) into Equipment Types and link every deployed asset
    let bundle_so_far = db.get_workspace_bundle()?;
    let mut eq_by_key: std::collections::HashMap<String, EquipmentType> = std::collections::HashMap::new();
    let mut eq_counter = 1usize;
    let mut rad_01_03_ids: Vec<String> = Vec::new();
    let mut coastal_radar_eq_id = String::new();
    let mut rtos_eq_id = String::new();

    for mut asset in bundle_so_far.assets.into_iter() {
        let key = format!("{}|{}", asset.manufacturer.trim(), asset.model.trim());
        let eq = eq_by_key.entry(key).or_insert_with(|| {
            let eq_id = Uuid::new_v4().to_string();
            let code = format!("EQ-{:02}", eq_counter);
            eq_counter += 1;
            EquipmentType {
                id: eq_id,
                code,
                name: format!("{} {}", asset.manufacturer, asset.model),
                manufacturer: asset.manufacturer.clone(),
                model: asset.model.clone(),
                cns_domain: asset.cns_domain.clone(),
                hardware_rev: asset.hardware_rev.clone(),
                software_version: asset.software_version.clone(),
                design_authority: asset.design_authority.clone(),
                conformity_route: asset.conformity_route.clone(),
                lifecycle_status: asset.lifecycle_status.clone(),
                end_of_sale_date: asset.end_of_sale_date.clone(),
                end_of_support_date: asset.end_of_support_date.clone(),
                spares_status: asset.spares_status.clone(),
                repair_status: asset.repair_status.clone(),
                lead_time_months: asset.lead_time_months,
                notes: format!("Shared equipment type for {} {} deployments.", asset.manufacturer, asset.model),
                created_at: now.clone(),
                updated_at: now.clone(),
            }
        });
        asset.equipment_type_id = Some(eq.id.clone());
        if asset.code == "RAD-01" || asset.code == "RAD-02" || asset.code == "RAD-03" {
            rad_01_03_ids.push(asset.id.clone());
            if asset.code == "RAD-01" {
                coastal_radar_eq_id = eq.id.clone();
            }
        }
        if asset.id == rtos.id {
            rtos_eq_id = eq.id.clone();
        }
        db.upsert_asset(&asset)?;
    }

    // Save Equipment Types and create 1 ObsolescenceAssessment per Equipment Type (not per deployed instance)
    for eq in eq_by_key.values() {
        db.upsert_equipment_type(eq)?;
        let (exposure, horizon, c, e, t, m, state) =
            if eq.lifecycle_status.contains("No viable") || eq.lifecycle_status.contains("unmaintainable") {
                ("Critical", "Urgent", 5, 5, 4, 4, "Under Review")
            } else if eq.lifecycle_status.contains("End of support") || eq.lifecycle_status.contains("Unsupported but") {
                ("High", "Active", 4, 4, 3, 3, "Under Review")
            } else if eq.lifecycle_status.contains("at risk") || eq.lifecycle_status.contains("End of sale") {
                ("Moderate", "Planned", 3, 3, 2, 2, "Approved")
            } else {
                ("Low", "Strategic", 2, 1, 1, 1, "Approved")
            };
        db.upsert_assessment(&ObsolescenceAssessment {
            id: Uuid::new_v4().to_string(),
            asset_id: eq.id.clone(),
            equipment_type_id: Some(eq.id.clone()),
            version: 1,
            lifecycle_status: eq.lifecycle_status.clone(),
            exposure_level: exposure.to_string(),
            intervention_horizon: horizon.to_string(),
            c_score: c,
            e_score: e,
            t_score: t,
            m_score: m,
            r_index: c * e * t * m,
            manufacturer_notes: format!("{} {} — {}", eq.manufacturer, eq.model, eq.lifecycle_status),
            maintainability_notes: eq.spares_status.clone(),
            operational_notes: "Evaluated at Equipment Type level across all deployed instances.".to_string(),
            safety_notes: "Subject to ANSP SMS & EU 2017/373 change assurance.".to_string(),
            security_notes: "Tracked under EU 2023/203 Part-IS baseline.".to_string(),
            regulatory_notes: format!("DA: {} | Route: {}", eq.design_authority, eq.conformity_route),
            economic_notes: format!("Estimated replacement lead time: {} months.", eq.lead_time_months),
            assessor: "SANS CNS Engineering".to_string(),
            approval_state: state.to_string(),
            content_hash: None,
            updated_at: now.clone(),
        })?;
    }

    db.upsert_consideration(&ConsiderationItem {
        id: Uuid::new_v4().to_string(),
        asset_id: None,
        equipment_type_ids: vec![coastal_radar_eq_id.clone(), rtos_eq_id.clone()],
        domain: "Technical resilience".to_string(),
        consideration_type: "Dependency".to_string(),
        description: "Shared Equipment-Type Risk: Coastal PSR/MSSR & RTOS platforms share legacy VxWorks 5.5 & BC635PCI timing.".to_string(),
        consequence: "Simultaneous spares exhaustion across coastal surveillance ring.".to_string(),
        controls: "Ring-fence spares and prioritize timing/OS substitution across all deployed heads.".to_string(),
        owner: "SANS Obsolescence Manager".to_string(),
        status: "Investigating".to_string(),
        created_at: now.clone(),
    })?;

    db.upsert_resolution_option(&ResolutionOption {
        id: Uuid::new_v4().to_string(),
        asset_id: first_psr_id.clone(),
        equipment_type_ids: vec![coastal_radar_eq_id.clone()],
        impacted_asset_ids: rad_01_03_ids.clone(),
        title: "Option A: Coastal Radar Plot-Extractor & Timing Substitution".to_string(),
        strategy_type: "Functional substitution".to_string(),
        description: "Replace VxWorks 5.5 extractor across deployed coastal radar instances RAD-01..03.".to_string(),
        design_auth_implications: "Thales DA change".to_string(),
        regulatory_implications: "EU 2017/373".to_string(),
        safety_requirements: "Latency & PD verification per radar site".to_string(),
        cybersecurity_implications: "Eliminates VxWorks 5.5".to_string(),
        continued_support_cost: 220.0,
        maintenance_cost: 120.0,
        spare_parts_cost: 80.0,
        mitigation_cost: 650.0,
        replacement_cost: 300.0,
        transition_cost: 180.0,
        training_cost: 45.0,
        decommissioning_cost: 15.0,
        residual_support_cost: 40.0,
        duration_months: 16,
        residual_exposure: "Moderate".to_string(),
        criteria_scores_json: r#"{"crit-tech":4,"crit-ops":4,"crit-reg":3,"crit-cost":4}"#.to_string(),
        pros: "Retains RF/antenna; resolves common-mode OS risk across all deployed heads.".to_string(),
        cons: "Requires OEM interface licensing and per-site SAT.".to_string(),
        created_at: now.clone(),
    })?;

    db.upsert_decision(&GovernanceDecision {
        id: Uuid::new_v4().to_string(),
        title: "Syldavia Coastal Radar (RAD-01..03) & Teschnitz ILS Gate Decision".to_string(),
        asset_id: Some(first_psr_id.clone()),
        equipment_type_ids: vec![coastal_radar_eq_id.clone()],
        impacted_asset_ids: rad_01_03_ids.clone(),
        owner: "SANS Obsolescence Manager".to_string(),
        approver_role: "Decision authority".to_string(),
        decision_required: "Approve DA engagement for RAD-01..03 substitution and emergency replacement of Teschnitz Mark 10 ILS.".to_string(),
        options_summary: "Option A (Substitution) vs Full Replacement".to_string(),
        constraints_assumptions: "Assumes Borduria/Poldavia FIR coordination unaffected during cutover.".to_string(),
        selected_decision: "".to_string(),
        rationale: "".to_string(),
        dissenting_views: "".to_string(),
        residual_exposure: "High until funded".to_string(),
        conditions: "".to_string(),
        status: "Under review".to_string(),
        signed_by: "".to_string(),
        signed_at: None,
        seal_hash: None,
        funding_approved_by: "".to_string(),
        funding_approved_at: None,
        pinned_refs_json: "{}".to_string(),
        updated_at: now.clone(),
    })?;

    let action_id = Uuid::new_v4().to_string();
    let sample_deployments: Vec<ActionAssetDeployment> = rad_01_03_ids
        .iter()
        .enumerate()
        .map(|(idx, aid)| ActionAssetDeployment {
            id: Uuid::new_v4().to_string(),
            action_id: action_id.clone(),
            asset_id: aid.clone(),
            status: if idx == 0 {
                "Deployed & Verified".to_string()
            } else if idx == 1 {
                "In Progress".to_string()
            } else {
                "Pending".to_string()
            },
            verified_by: if idx == 0 { "SANS Surveillance Lead".to_string() } else { "".to_string() },
            verified_at: if idx == 0 { Some(now.clone()) } else { None },
            verification_evidence: if idx == 0 {
                "SAT-RAD01-2026-12 signed off after cutover".to_string()
            } else {
                "".to_string()
            },
        })
        .collect();

    db.upsert_action(&InterventionAction {
        id: action_id,
        decision_id: None,
        asset_id: Some(first_psr_id.clone()),
        equipment_type_ids: vec![coastal_radar_eq_id.clone()],
        deployments: sample_deployments,
        description: "Deploy & verify plot-extractor & timing substitution across RAD-01..03".to_string(),
        responsible_person: "SANS Data Comms & Surveillance".to_string(),
        due_date: "2027-04-01".to_string(),
        budget_k: 650.0,
        status: "In progress".to_string(),
        verification_evidence: "".to_string(),
        created_at: now.clone(),
    })?;

    db.upsert_consideration(&ConsiderationItem {
        id: Uuid::new_v4().to_string(),
        asset_id: None,
        equipment_type_ids: vec![coastal_radar_eq_id.clone()],
        domain: "Safety".to_string(),
        consideration_type: "Regulatory question".to_string(),
        description: "Flagged for ANSP Safety Case (EU 2017/373 ATM/ANS.OR.A.045): Coastal radar processor substitution & Teschnitz ILS replacement require functional-system change safety assessment in the SMS.".to_string(),
        consequence: "Change cannot enter operational service without SMS safety case sign-off.".to_string(),
        controls: "Covered in ANSP Safety Case (tracked as a consideration here, not as recorded compliance evidence).".to_string(),
        owner: "SANS Safety Specialist".to_string(),
        status: "Open".to_string(),
        created_at: now.clone(),
    })?;

    db.upsert_reg_applicability(&RegulatoryApplicability {
        id: Uuid::new_v4().to_string(),
        reg_source_id: "EU-2023-1768".to_string(),
        article_ref: "Equipment Conformity (SoC / DDC)".to_string(),
        asset_id: Some(first_psr_id.clone()),
        responsible_function: "SANS Engineering & DPO".to_string(),
        status: "Applicable - Action Required".to_string(),
        notes: "Verify Thales ATM DPO conformity route for replacement plot extractor.".to_string(),
        updated_at: now.clone(),
    })?;

    db.insert_triggered_review_if_absent(
        "Equipment Type End of Support announced (2027-12-31) with shared VxWorks 5.5 dependency",
        "Lifecycle Exposure",
        "equipment_type",
        &coastal_radar_eq_id,
        "Thales STAR 2000 / RSM 970S (Coastal Radar Equipment Type)",
    )?;

    db.upsert_meeting_minute(&MeetingMinute {
        id: Uuid::new_v4().to_string(),
        template_type: "Obsolescence Review Board (ORB)".to_string(),
        title: "SANS Q4 ORB — Syldavia Coastal Radars, 18 Airband Channels & Teschnitz ILS".to_string(),
        meeting_date: "2026-12-12T09:30".to_string(),
        attendees: "Klow ACC Lead, Zileheroum Eng, Dbragov Coastal Lead, InfoSec".to_string(),
        linked_asset_ids: "RAD-01, RAD-02, RAD-03, NAV-ILS-TST, INF-RTOS-01".to_string(),
        agenda: "1. Coastal radar EoS\n2. Teschnitz Wilcox Mark 10 ILS no-support status\n3. 18 airband frequency spares".to_string(),
        discussion_notes: "Confirmed Teschnitz Mark 10 ILS has no viable OEM support route. Coastal RAD-01..04 share VxWorks 5.5 timing.".to_string(),
        decisions_summary: "Prioritize Teschnitz ILS replacement and RAD-01..03 extractor substitution.".to_string(),
        actions_summary: "Coordinate cutover windows with Borduria FIR (Szohôd) and Poldavia FIR.".to_string(),
        created_by: "SANS Obsolescence Manager".to_string(),
        created_at: now.clone(),
        updated_at: now,
    })?;

    db.log_audit(
        "System",
        "system",
        "SYLDAVIA_PORTFOLIO_LOADED",
        "SANS_PORTFOLIO",
        "Loaded Syldavia (SANS) coastal ANSP portfolio: 3 ACCs, 3 adjacent FIRs, 6 airports (VOR/DME+ILS), 9 radars, 6+3 A/G sites, 18 airband frequencies",
        "",
    )?;
    Ok(())
}
