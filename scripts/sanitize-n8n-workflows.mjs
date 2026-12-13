import fs from 'node:fs';
import path from 'node:path';

const WORKFLOWS_DIR = path.resolve('workflows');

// Redaction rules for live Google Workspace IDs, n8n credentials, and internal workflow references
const STRING_REPLACEMENTS = [
  {
    label: 'Google Operational Sheet ID',
    pattern: /1vGCFVK5biC7yqciwcSAax35BEOFgldWA-meYlvG74bE/g,
    replacement: 'REPLACE_WITH_GOOGLE_OPERATIONAL_SHEET_ID',
  },
  {
    label: 'Google Drive Store_1_Intake Folder ID',
    pattern: /1lDmTLP_ijBRpmSWCqh5b0SLq0OXlLKAT/g,
    replacement: 'REPLACE_WITH_DRIVE_FOLDER_STORE_1_INTAKE',
  },
  {
    label: 'Google Drive Store_1_Archive Folder ID',
    pattern: /1w3mLnwe_I4gcr1aFLoNI8tMn9J5shaoO/g,
    replacement: 'REPLACE_WITH_DRIVE_FOLDER_STORE_1_ARCHIVE',
  },
  {
    label: 'Google Drive Store_2_Working Folder ID',
    pattern: /1p7x8yLtMtcxK3-R-y6S8bn8CgoXUWmL_/g,
    replacement: 'REPLACE_WITH_DRIVE_FOLDER_STORE_2_WORKING',
  },
  {
    label: 'Google Drive Store_4_Master_Resumes Folder ID',
    pattern: /1rrKXguGwzIwz3i6hK169LoqLsQuSG_fF/g,
    replacement: 'REPLACE_WITH_DRIVE_FOLDER_STORE_4_MASTER_RESUMES',
  },
  {
    label: 'n8n Google Sheets Credential ID',
    pattern: /"QLhD9RTNXdNB0E0g"/g,
    replacement: '"REPLACE_WITH_N8N_GOOGLE_SHEETS_CREDENTIAL_ID"',
  },
  {
    label: 'n8n Google Drive Credential ID',
    pattern: /"1NRyQ9PvTCIHvcey"/g,
    replacement: '"REPLACE_WITH_N8N_GOOGLE_DRIVE_CREDENTIAL_ID"',
  },
  {
    label: 'n8n Sub-Workflow ID (WF-P01-01b)',
    pattern: /nY4haDaGKX0rlAeI/g,
    replacement: 'REPLACE_WITH_N8N_SUBWORKFLOW_ID_WF_P01_01B',
  },
];

function sanitizeNodeObject(obj, state = { mutated: false }) {
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeNodeObject(item, state));
  }
  if (obj && typeof obj === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (
        key === 'webhookId' &&
        typeof value === 'string' &&
        value !== 'REPLACE_WITH_N8N_WEBHOOK_ID'
      ) {
        state.mutated = true;
        cleaned[key] = 'REPLACE_WITH_N8N_WEBHOOK_ID';
      } else if (
        key === 'cachedResultUrl' &&
        typeof value === 'string' &&
        value.includes('docs.google.com/spreadsheets/d/') &&
        !value.includes('REPLACE_WITH_GOOGLE_OPERATIONAL_SHEET_ID')
      ) {
        state.mutated = true;
        cleaned[key] = value.replace(
          /docs\.google\.com\/spreadsheets\/d\/[^/]+/,
          'docs.google.com/spreadsheets/d/REPLACE_WITH_GOOGLE_OPERATIONAL_SHEET_ID',
        );
      } else {
        cleaned[key] = sanitizeNodeObject(value, state);
      }
    }
    return cleaned;
  }
  return obj;
}

function collectJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      files.push(fullPath);
    }
  }
  return files;
}

const jsonFiles = collectJsonFiles(WORKFLOWS_DIR);
const checkOnly = process.argv.includes('--check');
let flaggedCount = 0;

for (const filePath of jsonFiles) {
  const original = fs.readFileSync(filePath, 'utf8');
  let sanitized = original;

  for (const rule of STRING_REPLACEMENTS) {
    sanitized = sanitized.replace(rule.pattern, rule.replacement);
  }

  const state = { mutated: sanitized !== original };
  const parsed = sanitizeNodeObject(JSON.parse(sanitized), state);

  if (state.mutated) {
    flaggedCount++;
    if (checkOnly) {
      console.error(
        `[FAIL] Unsanitized workflow JSON: ${path.relative(process.cwd(), filePath)}`,
      );
    } else {
      const formatted = JSON.stringify(parsed, null, 2) + '\n';
      fs.writeFileSync(filePath, formatted, 'utf8');
      console.log(`[SANITIZED] ${path.relative(process.cwd(), filePath)}`);
    }
  }
}

if (checkOnly && flaggedCount > 0) {
  process.exit(1);
}

console.log(
  `Workflow check complete: ${jsonFiles.length} file(s) scanned, ${flaggedCount} file(s) ${checkOnly ? 'flagged' : 'updated'}.`,
);