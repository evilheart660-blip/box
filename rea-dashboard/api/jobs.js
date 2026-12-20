import dns from "node:dns/promises";
import net from "node:net";

function isPrivateAddress(address) {
  if (net.isIP(address) === 4) {
    const p = address.split(".").map(Number);
    return p[0] === 10 || p[0] === 127 || p[0] === 0 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || p[0] >= 224;
  }
  return address === "::1" || address === "::" || /^f[cd]/i.test(address) ||
    /^fe[89ab]/i.test(address) || address.toLowerCase().startsWith("::ffff:127.");
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.DASHBOARD_API_KEY || req.headers["x-dashboard-key"] !== process.env.DASHBOARD_API_KEY) {
    return res.status(401).json({ error: "Invalid dashboard access code" });
  }
  const { sourceUrl, targetKind, authorized } = req.body || {};
  if (authorized !== true) return res.status(400).json({ error: "Authorization confirmation is required" });
  if (!["website", "javascript", "apk", "file"].includes(targetKind)) {
    return res.status(400).json({ error: "Unsupported target type" });
  }
  let parsed;
  try { parsed = new URL(sourceUrl); } catch { return res.status(400).json({ error: "Enter a valid URL" }); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return res.status(400).json({ error: "Only credential-free HTTPS URLs are accepted" });
  }
  if (["localhost", "127.0.0.1", "::1"].includes(parsed.hostname.toLowerCase()) || parsed.hostname.endsWith(".local")) {
    return res.status(400).json({ error: "Local and private hosts are not accepted" });
  }
  try {
    const records = await dns.lookup(parsed.hostname, { all: true, verbatim: true });
    if (!records.length || records.some(r => isPrivateAddress(r.address))) {
      return res.status(400).json({ error: "The host must resolve only to public IP addresses" });
    }
  } catch { return res.status(400).json({ error: "Could not resolve the public host" }); }

  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || "evilheart660-blip";
  const repo = process.env.GITHUB_REPO || "box";
  const workflow = process.env.GITHUB_WORKFLOW || "rea-worker.yml";
  const ref = process.env.GITHUB_REF || "main";
  if (!token) return res.status(503).json({ error: "Set GITHUB_TOKEN in Vercel environment variables" });

  const api = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflow}/dispatches`;
  const response = await fetch(api, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "content-type": "application/json", "x-github-api-version": "2022-11-28" },
    body: JSON.stringify({ ref, inputs: { source_url: parsed.toString(), target_kind: targetKind, authorized: "true" } })
  });
  if (!response.ok) return res.status(502).json({ error: `GitHub rejected the job request (${response.status})` });
  return res.status(202).json({ queued: true, runUrl: `https://github.com/${owner}/${repo}/actions/workflows/${workflow}` });
}