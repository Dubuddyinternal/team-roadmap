// =====================================================================
// CLAUDE PIPELINE: where the videos live, as short-lived links.
//
// Nobody else ever gets storage keys: the browser and the routine only
// receive links that work for one file, for a limited time.
//   R2 (Vercel):  presigned S3 links to the Cloudflare R2 bucket
//   local (Mac):  signed links to /api/pipeline/local-file on the local server
// =====================================================================
import { fetchRetry } from "./net.js";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { FILES, R2, BASE_URL, SECRET, PIPE_DIR } from "./config.js";

const DAY = 86400;
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const hmac = (k, s) => crypto.createHmac("sha256", k).update(s).digest();
const sha256 = s => crypto.createHash("sha256").update(s).digest("hex");

// every file of a job sits under jobs/<team>/<card>/
export const keyFor = (team, card, name) => `jobs/${team}/${card}/${name}`;

// AWS Signature V4 query presign, which R2 speaks (region "auto"). Exported for the test in local/test-sigv4.mjs.
export function presignV4({ method, host, path: p, region, accessKey, secretKey, expires, now = new Date(), extra = {} }) {
  const amz = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = amz.slice(0, 8), scope = `${day}/${region}/s3/aws4_request`;
  const q = { ...extra, "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${accessKey}/${scope}`, "X-Amz-Date": amz,
    "X-Amz-Expires": String(Math.min(expires, 7 * DAY)), "X-Amz-SignedHeaders": "host" };
  const query = Object.keys(q).sort().map(k => `${enc(k)}=${enc(q[k])}`).join("&");
  const canonical = [method, p, query, `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amz, scope, sha256(canonical)].join("\n");
  const kSign = hmac(hmac(hmac(hmac("AWS4" + secretKey, day), region), "s3"), "aws4_request");
  return `https://${host}${p}?${query}&X-Amz-Signature=${crypto.createHmac("sha256", kSign).update(toSign).digest("hex")}`;
}
const r2Link = (method, key, expires, extra) => {
  const u = presignV4({ method, host: `${R2.account}.r2.cloudflarestorage.com`,
    path: `/${R2.bucket}${key ? "/" + key.split("/").map(enc).join("/") : ""}`, region: "auto", accessKey: R2.key, secretKey: R2.secret, expires, extra });
  // tests only: a stand-in for R2 on this computer
  return process.env.R2_TEST_ORIGIN ? u.replace(/^https:\/\/[^/]+/, process.env.R2_TEST_ORIGIN) : u;
};

// local: a link to the local server, signed so only links we handed out work
const localSig = (method, key, exp) => crypto.createHmac("sha256", SECRET).update(`${method}\n${key}\n${exp}`).digest("hex").slice(0, 32);
function localLink(method, key, expires) {
  const exp = Math.floor(Date.now() / 1000) + expires;
  return `${BASE_URL}/api/pipeline/local-file?key=${enc(key)}&m=${method}&exp=${exp}&sig=${localSig(method, key, exp)}`;
}

// saveAs: a file name — the link then makes the browser save the file (Content-Disposition: attachment) under that name
const disposition = name => { const n = String(name).replace(/[\r\n"\\]/g, "_").slice(0, 150);
  return `attachment; filename="${n.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(n)}`; };
export const downloadLink = (key, expires = DAY, saveAs) => FILES === "r2"
  ? r2Link("GET", key, expires, saveAs ? { "response-content-disposition": disposition(saveAs) } : undefined)
  : localLink("GET", key, expires) + (saveAs ? "&dl=" + enc(String(saveAs).slice(0, 150)) : "");
export const uploadLink = (key, expires = DAY) => FILES === "r2" ? r2Link("PUT", key, expires) : localLink("PUT", key, expires);

export async function removeFile(key) {
  if (FILES === "r2") { await fetchRetry(r2Link("DELETE", key, 600), { method: "DELETE" }); return; }
  fs.rmSync(path.join(PIPE_DIR, key), { force: true });
}

// R2 multipart upload, for big files copied in pieces (each piece one PUT; all pieces but the last the same size)
const xmlTag = (x, t) => ((new RegExp(`<${t}>([^<]*)</${t}>`)).exec(x) || [])[1] || "";
export const multipart = {
  async start(key) {
    const r = await fetchRetry(r2Link("POST", key, 600, { uploads: "" }), { method: "POST" });
    const x = await r.text(); if (!r.ok || !xmlTag(x, "UploadId")) throw new Error(`Storage refused the upload (${r.status})`);
    return xmlTag(x, "UploadId");
  },
  async part(key, uploadId, n, buf) {
    const r = await fetchRetry(r2Link("PUT", key, 600, { partNumber: String(n), uploadId }), { method: "PUT", body: buf, headers: { "content-length": String(buf.length) } });
    if (!r.ok) throw new Error(`Storage refused piece ${n} (${r.status})`);
    return (r.headers.get("etag") || "").replace(/"/g, "");
  },
  async finish(key, uploadId, etags) {
    const xml = "<CompleteMultipartUpload>" + etags.map((e, i) => `<Part><PartNumber>${i + 1}</PartNumber><ETag>"${e}"</ETag></Part>`).join("") + "</CompleteMultipartUpload>";
    const r = await fetchRetry(r2Link("POST", key, 600, { uploadId }), { method: "POST", body: xml, headers: { "content-type": "application/xml" } });
    const x = await r.text(); if (!r.ok || /<Error>/.test(x)) throw new Error(`Storage couldn't join the pieces (${r.status}${xmlTag(x, "Message") ? ": " + xmlTag(x, "Message") : ""})`);
  },
  async abort(key, uploadId) { await fetchRetry(r2Link("DELETE", key, 600, { uploadId }), { method: "DELETE" }).catch(() => {}); },
};

// is the file still there? (used to prove a delete really happened)
export async function fileExists(key) {
  // only a real "not found" counts as gone; any other answer (403, 5xx) is treated as "still there", so a
  // delete is never reported as done by mistake and a link is never left out by mistake
  if (FILES === "r2") { const r = await fetchRetry(r2Link("HEAD", key, 600), { method: "HEAD" }); return r.status !== 404; }
  return fs.existsSync(path.join(PIPE_DIR, key));
}

// every file under a folder (or the whole bucket with ""), with sizes: [{ key, size, at }]
export async function listFiles(prefix = "") {
  if (FILES !== "r2") {
    const root = path.join(PIPE_DIR, prefix), out = [];
    const walk = d => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      es.forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) walk(f);
        else { const st = fs.statSync(f); out.push({ key: path.relative(PIPE_DIR, f).split(path.sep).join("/"), size: st.size, at: st.mtime.toISOString() }); } }); };
    if (fs.existsSync(root) && fs.statSync(root).isFile()) { const st = fs.statSync(root); return [{ key: prefix, size: st.size, at: st.mtime.toISOString() }]; }
    walk(root); return out;
  }
  const out = []; let token = "";
  for (let i = 0; i < 200; i++) {   // up to 200 000 files
    const extra = { "list-type": "2", "max-keys": "1000", ...(prefix ? { prefix } : {}), ...(token ? { "continuation-token": token } : {}) };
    const r = await fetchRetry(r2Link("GET", "", 600, extra));
    if (!r.ok) throw new Error(`Storage list failed (${r.status})`);
    const x = await r.text();
    for (const m of x.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const g = t => ((new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)).exec(m[1]) || [])[1] || "";
      out.push({ key: g("Key").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"),
        size: Number(g("Size")) || 0, at: g("LastModified") });
    }
    token = (/<NextContinuationToken>([^<]+)</.exec(x) || [])[1] || "";
    if (!/<IsTruncated>true</.test(x) || !token) break;
  }
  return out;
}

// ---- the local server's side of local links (not used on Vercel) ----
export function serveLocalFile(req, res, url) {
  const key = url.searchParams.get("key") || "", m = url.searchParams.get("m"), exp = Number(url.searchParams.get("exp"));
  const file = path.join(PIPE_DIR, key);
  const bad = (code, msg) => { res.writeHead(code, { "content-type": "text/plain" }); res.end(msg); };
  if (!key || key.includes("..") || !file.startsWith(PIPE_DIR + path.sep)) return bad(400, "Bad key");
  if (m !== req.method || exp < Date.now() / 1000 || localSig(m, key, exp) !== url.searchParams.get("sig")) return bad(403, "Link expired or not valid");

  if (m === "PUT") {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + ".part", out = fs.createWriteStream(tmp);
    req.pipe(out);
    out.on("finish", () => { fs.renameSync(tmp, file); res.writeHead(200); res.end("ok"); });
    out.on("error", e => bad(500, e.message));
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return bad(404, "Not found");
    const type = { ".mp4": "video/mp4", ".mov": "video/quicktime", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
      ".pdf": "application/pdf", ".zip": "application/zip", ".json": "application/json",
      ".md": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".gz": "application/gzip" }[path.extname(file).toLowerCase()] || "application/octet-stream";
    const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
    if (r) {   // byte ranges, so the video player can seek
      const a = r[1] ? Number(r[1]) : 0, b = r[2] ? Math.min(Number(r[2]), st.size - 1) : st.size - 1;
      res.writeHead(206, { "content-type": type, "accept-ranges": "bytes", "content-range": `bytes ${a}-${b}/${st.size}`, "content-length": b - a + 1 });
      return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    const dl = url.searchParams.get("dl");
    res.writeHead(200, { "content-type": type, "accept-ranges": "bytes", "content-length": st.size, ...(dl ? { "content-disposition": disposition(dl) } : {}) });
    fs.createReadStream(file).pipe(res);
  });
}
