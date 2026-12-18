/**
 * Links the old website's learner documents to the admissions already in the "Admission" table.
 *
 * The old site saved each learner's uploads (Aadhaar, PAN, photo, signature, marksheets) in
 * S3 under  learner/<LearnerName>/<file>_<unix time>.<ext>.  Those files were copied to the
 * VPS at  <MEDIA_ROOT>/learner/  (default /var/www/prod-s3/learner). The old admissions were
 * imported from admissions-data.json, but without their documents.
 *
 * This script matches each learner/ folder to an admission by name, works out which file is
 * which document from its file name, and stores the links in Admission.documents. The links
 * point at /api/admissions/documents/..., which only logged-in staff can open.
 *
 *   npm run db:link-legacy-docs                         dry run: writes the report, changes nothing
 *   npm run db:link-legacy-docs -- --apply              saves the matched documents
 *   npm run db:link-legacy-docs -- --map fixes.csv      also use hand-made matches (see below)
 *   npm run db:link-legacy-docs -- --root /other/path   media folder (default MEDIA_ROOT or /var/www/prod-s3)
 *   npm run db:link-legacy-docs -- --overwrite          also replace documents that are already set
 *
 * Report: legacy-documents-report.csv in the current folder, one row per learner/ folder,
 * with status matched / ambiguous / unmatched / has-documents / empty.
 *
 * Fixing the leftovers: make a CSV with two columns, folder,admissionId (for example
 *   NIKHIL RAJPUTHENPURAKKAL RAJAN,adm-1873 ) and pass it with --map. Those rows win over
 * the automatic match. Safe to run again: admissions that already have documents are skipped.
 */
const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const APPLY = flag("--apply");
const OVERWRITE = flag("--overwrite");
const ROOT = path.resolve(option("--root") || process.env.MEDIA_ROOT || "/var/www/prod-s3");
const LEARNER_DIR = path.join(ROOT, "learner");
const MAP_FILE = option("--map");
const REPORT = path.resolve("legacy-documents-report.csv");
const URL_PREFIX = "/api/admissions/documents/learner/";
// A folder's upload time and the admission date must be this close to pick between
// several admissions with the same name.
const MAX_DAYS_APART = 60;

const norm = (s) =>
  String(s || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

// file name → document key used by the admin's Documents tab
const RULES = [
  ["aadharCard", /a+dh?a+r|adhar|aadhaar|\buid\b/i],
  ["panCard", /pan[\s_-]*card|(^|[^a-z])pan([^a-z]|$)/i],
  ["signature", /sign/i],
  ["passportPhoto", /photo|passport|selfie|\bpic\b|\bdp\b/i],
  ["tenthMarksheet", /10th|tenth|\bssc\b|matric|\bx\b[\s_-]*(class|marksheet)/i],
  ["diplomaOr12thMarksheet", /12th|twelfth|\bhsc\b|diploma|intermediate|\bxii\b/i],
  [
    "graduationMarksheet",
    /grad|degree|bachelor|master|\bb[\s.]?(a|sc|com|tech|ed)\b|\bm[\s.]?(a|sc|com)\b|marksheet|mark[\s_-]*sheet|transcript/i,
  ],
];

function classify(folder, files) {
  const docs = {};
  let n = 0;
  for (const f of files) {
    const base = path.basename(f.rel).replace(/_\d{9,11}(?=\.[^.]+$)/, "");
    const rule = RULES.find(([key, re]) => !docs[key] && re.test(base));
    const key = rule ? rule[0] : `document${++n}`;
    docs[key] = URL_PREFIX + [folder, ...f.rel.split("/")].map(encodeURIComponent).join("/");
  }
  return docs;
}

function listFiles(dir, rel = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...listFiles(abs, r));
    else if (entry.isFile() && fs.statSync(abs).size > 0) {
      const m = entry.name.match(/_(\d{9,11})\.[^.]+$/);
      out.push({ rel: r, time: m ? Number(m[1]) * 1000 : null });
    }
  }
  return out.sort((a, b) => a.rel.localeCompare(b.rel));
}

function readMap(file) {
  const map = new Map();
  if (!file) return map;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const i = line.lastIndexOf(",");
    const folder = line.slice(0, i).trim().replace(/^"|"$/g, "");
    const id = line
      .slice(i + 1)
      .trim()
      .replace(/^"|"$/g, "");
    if (folder && id && folder.toLowerCase() !== "folder") map.set(folder, id);
  }
  return map;
}

const csv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

async function main() {
  if (!fs.existsSync(LEARNER_DIR)) {
    console.error(`Folder not found: ${LEARNER_DIR}`);
    process.exit(1);
  }
  const prisma = new PrismaClient();
  try {
    const admissions = await prisma.admission.findMany({
      select: { id: true, name: true, admissionDate: true, documents: true },
    });
    const byId = new Map(admissions.map((a) => [a.id, a]));
    const byName = new Map();
    for (const a of admissions) {
      const k = norm(a.name);
      if (!byName.has(k)) byName.set(k, []);
      byName.get(k).push(a);
    }
    const manual = readMap(MAP_FILE);

    const rows = [];
    const taken = new Map(); // admission id → folder already linked to it
    const updates = [];
    const folders = fs
      .readdirSync(LEARNER_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();

    for (const folder of folders) {
      const files = listFiles(path.join(LEARNER_DIR, folder));
      const times = files.map((f) => f.time).filter(Boolean);
      const uploaded = times.length ? Math.min(...times) : null;
      const row = {
        folder,
        files: files.length,
        uploaded: day(uploaded),
        status: "",
        admission: null,
        note: "",
      };
      rows.push(row);

      if (!files.length) {
        row.status = "empty";
        continue;
      }

      let match = null;
      if (manual.has(folder)) {
        match = byId.get(manual.get(folder));
        if (!match) {
          row.status = "unmatched";
          row.note = `admissionId ${manual.get(folder)} from --map not found`;
          continue;
        }
        row.note = "from --map";
      } else {
        const candidates = byName.get(norm(folder)) || [];
        if (candidates.length === 1) match = candidates[0];
        else if (candidates.length > 1) {
          const ranked = uploaded
            ? candidates
                .map((a) => ({
                  a,
                  gap: Math.abs(new Date(a.admissionDate).getTime() - uploaded) / 864e5,
                }))
                .sort((x, y) => x.gap - y.gap)
            : [];
          if (
            ranked.length &&
            ranked[0].gap <= MAX_DAYS_APART &&
            (ranked.length < 2 || ranked[1].gap > MAX_DAYS_APART)
          ) {
            match = ranked[0].a;
            row.note = `picked from ${candidates.length} with this name by date`;
          } else {
            row.status = "ambiguous";
            row.note = `${candidates.length} admissions with this name: ${candidates.map((a) => `${a.id} (${day(a.admissionDate)})`).join(", ")}`;
            continue;
          }
        } else {
          row.status = "unmatched";
          // Suggestions: same first name, admitted near the upload date
          const first = norm(folder.split(/\s+|(?=[A-Z][a-z])/)[0]);
          const near =
            first.length >= 3 && uploaded
              ? admissions.filter(
                  (a) =>
                    norm(a.name).startsWith(first) &&
                    Math.abs(new Date(a.admissionDate).getTime() - uploaded) / 864e5 <=
                      MAX_DAYS_APART
                )
              : [];
          if (near.length && near.length <= 5)
            row.note = `maybe: ${near.map((a) => `${a.id} ${a.name} (${day(a.admissionDate)})`).join("; ")}`;
          continue;
        }
      }

      row.admission = match;
      if (taken.has(match.id)) {
        row.status = "ambiguous";
        row.note = `${match.id} is already matched to folder "${taken.get(match.id)}"`;
        continue;
      }
      let existing = {};
      try {
        existing = match.documents ? JSON.parse(match.documents) : {};
      } catch {}
      if (Object.keys(existing).length && !OVERWRITE) {
        row.status = "has-documents";
        continue;
      }
      taken.set(match.id, folder);
      row.status = "matched";
      updates.push({ id: match.id, documents: classify(folder, files) });
    }

    const header = "folder,files,uploaded,status,admissionId,admissionName,admissionDate,note";
    const lines = rows.map((r) =>
      [
        r.folder,
        r.files,
        r.uploaded,
        r.status,
        r.admission?.id,
        r.admission?.name,
        day(r.admission?.admissionDate),
        r.note,
      ]
        .map(csv)
        .join(",")
    );
    fs.writeFileSync(REPORT, [header, ...lines].join("\n") + "\n");

    const count = (s) => rows.filter((r) => r.status === s).length;
    console.log(`learner/ folders: ${rows.length}   admissions in table: ${admissions.length}`);
    console.log(
      `matched: ${count("matched")}   ambiguous: ${count("ambiguous")}   unmatched: ${count("unmatched")}   ` +
        `already had documents: ${count("has-documents")}   empty: ${count("empty")}`
    );
    console.log(`Report: ${REPORT}`);

    if (!APPLY) {
      console.log("Dry run: nothing saved. Run again with --apply to save the matched rows.");
      return;
    }
    for (const u of updates)
      await prisma.admission.update({
        where: { id: u.id },
        data: { documents: JSON.stringify(u.documents) },
      });
    console.log(`Saved documents on ${updates.length} admissions.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
