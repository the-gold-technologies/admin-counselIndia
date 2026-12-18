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
 * Fixing the leftovers: make a CSV with two columns, folder,admissionId (several ids may be
 * given separated by spaces, for one person with several admissions; for example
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
// When different people with one name share a folder, a file goes to the admission made
// within this many days of the upload.
const SPLIT_DAYS = 3;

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

function classify(files) {
  const docs = {};
  let n = 0;
  for (const f of files) {
    const base = path.basename(f.rel).replace(/_\d{9,11}(?=\.[^.]+$)/, "");
    const rule = RULES.find(([key, re]) => !docs[key] && re.test(base));
    const key = rule ? rule[0] : `document${++n}`;
    docs[key] = URL_PREFIX + f.rel.split("/").map(encodeURIComponent).join("/");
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
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        admissionDate: true,
        documents: true,
      },
    });
    const byId = new Map(admissions.map((a) => [a.id, a]));
    const byName = new Map();
    for (const a of admissions) {
      const k = norm(a.name);
      if (!byName.has(k)) byName.set(k, []);
      byName.get(k).push(a);
    }
    const manual = readMap(MAP_FILE);

    // The old site sometimes made two folders for one learner that differ only in
    // case or spacing (AbidaKhaliq / ABIDAKHALIQ): treat them as one.
    const groups = new Map();
    for (const e of fs.readdirSync(LEARNER_DIR, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const k = manual.has(e.name) ? `map:${e.name}` : norm(e.name) || `raw:${e.name}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e.name);
    }

    // Several admissions with one name and the same email or mobile are the same person
    // (re-enrolment, a second course, or a duplicate row): they all get the documents.
    const digits = (s) =>
      String(s || "")
        .replace(/\D/g, "")
        .slice(-10);
    const samePerson = (list) =>
      list.length > 1 &&
      (list.every(
        (a) => a.email && a.email.trim().toLowerCase() === list[0].email.trim().toLowerCase()
      ) ||
        list.every(
          (a) => digits(a.mobile).length === 10 && digits(a.mobile) === digits(list[0].mobile)
        ));

    const rows = [];
    const taken = new Map(); // admission id → folder already linked to it
    const updates = [];

    for (const names of [...groups.values()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const folder = names.sort().join(" + ");
      const files = names
        .flatMap((n) =>
          listFiles(path.join(LEARNER_DIR, n)).map((f) => ({ ...f, rel: `${n}/${f.rel}` }))
        )
        .sort((a, b) => (a.time || 0) - (b.time || 0) || a.rel.localeCompare(b.rel));
      const times = files.map((f) => f.time).filter(Boolean);
      const uploaded = times.length ? Math.min(...times) : null;
      const row = {
        folder,
        files: files.length,
        uploaded: day(uploaded),
        status: "",
        admissions: [],
        note: "",
      };
      rows.push(row);

      if (!files.length) {
        row.status = "empty";
        continue;
      }

      let matches = [];
      const filesFor = new Map(); // admission id → its files, when a folder is split
      if (manual.has(names[0])) {
        const ids = manual
          .get(names[0])
          .split(/[\s;|]+/)
          .filter(Boolean);
        matches = ids.map((id) => byId.get(id)).filter(Boolean);
        if (matches.length !== ids.length) {
          row.status = "unmatched";
          row.note = `admissionId from --map not found: ${ids.filter((id) => !byId.has(id)).join(" ")}`;
          continue;
        }
        row.note = "from --map";
      } else {
        const candidates = byName.get(norm(names[0])) || [];
        if (candidates.length === 1) matches = candidates;
        else if (samePerson(candidates)) {
          matches = candidates;
          row.note = `same person, ${candidates.length} admissions`;
        } else if (candidates.length > 1) {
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
            matches = [ranked[0].a];
            row.note = `picked from ${candidates.length} with this name by date`;
          } else {
            // Different people sharing one folder: give each file to the admission made
            // closest to the file's upload time (within SPLIT_DAYS, and clearly closest).
            const owner = (f) => {
              if (!f.time) return null;
              const r = candidates
                .map((a) => ({
                  a,
                  gap: Math.abs(new Date(a.admissionDate).getTime() - f.time) / 864e5,
                }))
                .sort((x, y) => x.gap - y.gap);
              return r[0].gap <= SPLIT_DAYS && r[1].gap - r[0].gap >= 0.5 ? r[0].a : null;
            };
            for (const f of files) {
              const a = owner(f);
              if (!a) continue;
              if (!filesFor.has(a.id)) filesFor.set(a.id, []);
              filesFor.get(a.id).push(f);
            }
            matches = candidates.filter((a) => filesFor.has(a.id));
            const left = files.length - [...filesFor.values()].reduce((n, l) => n + l.length, 0);
            if (!matches.length) {
              row.status = "ambiguous";
              row.note = `${candidates.length} different people with this name: ${candidates.map((a) => `${a.id} (${day(a.admissionDate)})`).join(", ")}`;
              continue;
            }
            row.note = `split by upload date: ${matches.map((a) => `${a.id} ${filesFor.get(a.id).length} files`).join(", ")}${left ? `; ${left} files not placed` : ""}`;
          }
        } else {
          row.status = "unmatched";
          // Suggestions: same first name, admitted near the upload date
          const first = norm(names[0].split(/\s+|(?=[A-Z][a-z])/)[0]);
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

      row.admissions = matches;
      const clash = matches.find((a) => taken.has(a.id));
      if (clash) {
        row.status = "ambiguous";
        row.note = `${clash.id} is already matched to folder "${taken.get(clash.id)}"`;
        continue;
      }
      const docsFor = (a) => classify(filesFor.get(a.id) || files);
      // Update an admission when it has no documents yet, or when its documents were all
      // set by an earlier run of this script and are now different (e.g. a merged folder).
      // Documents uploaded through the new website form are never replaced (unless --overwrite).
      const todo = matches.filter((a) => {
        let existing = {};
        try {
          existing = a.documents ? JSON.parse(a.documents) : {};
        } catch {}
        const urls = Object.values(existing);
        if (OVERWRITE || !urls.length) return true;
        return (
          urls.every((u) => String(u).startsWith(URL_PREFIX)) &&
          a.documents !== JSON.stringify(docsFor(a))
        );
      });
      matches.forEach((a) => taken.set(a.id, folder));
      if (!todo.length) {
        row.status = "has-documents";
        continue;
      }
      row.status = "matched";
      for (const a of todo) updates.push({ id: a.id, documents: docsFor(a) });
    }

    const header = "folder,files,uploaded,status,admissionId,admissionName,admissionDate,note";
    const lines = rows.map((r) =>
      [
        r.folder,
        r.files,
        r.uploaded,
        r.status,
        r.admissions.map((a) => a.id).join(" "),
        r.admissions[0]?.name,
        r.admissions.map((a) => day(a.admissionDate)).join(" "),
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
