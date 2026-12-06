# CareerFlow n8n Orchestration Workflows

This directory houses version-controlled, credential-sanitized **n8n workflow definitions** implementing Process P01 execution contracts (`EC-01` through `EC-08`) and Module M08 interactive interview webhooks (`CF-ARCH-FREEZE-V1.0` and `CF-SPEC-M08-INTERVIEW-V1.0`).

## Directory Structure

- `workflows/master/` — Entry-point intake watchers and final lifecycle sealing orchestrators.
- `workflows/sub-workflows/` — Modular execution contracts (`EC-01b` through `EC-07`), M08 webhook endpoints, and Master Resume compilers.

## Workflow Inventory (12 P01 Workflows)

| File Path                                                                     | Execution Contract / Module                                   | Trigger Mode                      |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------- |
| `master/WF_P01_01_Intake_Watcher_Document_Stager.json`                        | EC-01 / M02 Intake Watcher & Document Stager                  | Manual / Sub-workflow Caller      |
| `master/WF_P01_09_EC_08_Lifecycle_Completion_Archive_Sealing.json`            | EC-08 Lifecycle Completion & Archive Sealing                  | Manual / Sub-workflow Caller      |
| `sub-workflows/WF_P01_01b_Source_File_Extraction_Parsing_Worker.json`         | EC-01b Multi-Format Source Extraction (TXT, DOCX, PDF, Image) | `executeWorkflowTrigger` / Manual |
| `sub-workflows/WF_P01_02_EC_02_Normalization_Claim_Construction.json`         | EC-02 / M05 Normalization & Claim Construction                | `executeWorkflowTrigger` / Manual |
| `sub-workflows/WF_P01_03_EC_03_Reconstruction_Gap_Detection.json`             | EC-03 / M06–M07 Reconstruction & Gap Detection                | `executeWorkflowTrigger` / Manual |
| `sub-workflows/WF_P01_03b_Interview_Queue_Dispatcher.json`                    | M08 Queue Dispatcher (`GET /webhook/p01-interview-next`)      | Webhook (`GET`)                   |
| `sub-workflows/WF_P01_03c_Interview_Turn_Ingestor.json`                       | M08 Turn Ingestor (`POST /webhook/p01-interview-turn`)        | Webhook (`POST`)                  |
| `sub-workflows/WF_P01_04_EC_04_Fact_Consistency_Contradiction_Detection.json` | EC-04 Fact Consistency & Contradiction Detection              | `executeWorkflowTrigger` / Manual |
| `sub-workflows/WF_P01_05_EC_05_Canonical_Synthesis_PSOT_Preparation.json`     | EC-05 / M09–M11 Canonical Synthesis & PSOT Preparation        | `executeWorkflowTrigger` / Manual |
| `sub-workflows/WF_P01_06_EC_06_Master_Resume_Representation_Derivation.json`  | EC-06 / M15–M16 Master Resume Representation Derivation       | `executeWorkflowTrigger` / Manual |
| `sub-workflows/WF_P01_07_Human_Gate_D_Transition_Resume_Version_Freeze.json`  | Human Gate D Transition & Resume Version Freeze               | Manual                            |
| `sub-workflows/WF_P01_08_Master_Resume_Document_Compiler.json`                | Master Resume Markdown/Document Compiler (Store 4)            | `executeWorkflowTrigger` / Manual |

## Sanitization & Import Protocol

1. **Sanitize Before Every Commit:** All live Google Sheet IDs, Google Drive folder IDs, n8n credential IDs, internal sub-workflow IDs, and webhook IDs are stripped before committing:
   ```bash
   pnpm workflows:sanitize
   pnpm workflows:check
   ```
2. **Importing Into n8n:**
   - Import the target JSON into your n8n instance.
   - Re-bind your Google Sheets OAuth2, Google Drive OAuth2, and AI Provider credentials (`ADR-0001`).
   - Replace `REPLACE_WITH_*` placeholders with your environment's resource IDs from `.env.server`.
