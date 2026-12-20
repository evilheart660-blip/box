#!/usr/bin/env python3
"""Download and inspect an authorized public target without executing it."""
import hashlib, ipaddress, json, pathlib, re, socket, sys, urllib.parse, urllib.request, zipfile

MAX_BYTES = 50 * 1024 * 1024
OUT = pathlib.Path("reports")
WORK = pathlib.Path("work")
OUT.mkdir(exist_ok=True)
WORK.mkdir(exist_ok=True)

def public_host(host):
    if not host or host.lower() == "localhost" or host.lower().endswith(".local"):
        raise ValueError("Local hostnames are not allowed")
    for info in socket.getaddrinfo(host, None, type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(info[4][0]).is_global:
            raise ValueError("Target resolves to a non-public address")

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u = urllib.parse.urlparse(newurl)
        if u.scheme != "https":
            raise ValueError("Redirects must remain HTTPS")
        public_host(u.hostname)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def main():
    url, kind = sys.argv[1], sys.argv[2]
    u = urllib.parse.urlparse(url)
    if u.scheme != "https" or u.username or u.password:
        raise ValueError("Only credential-free HTTPS URLs are accepted")
    public_host(u.hostname)
    opener = urllib.request.build_opener(SafeRedirect())
    request = urllib.request.Request(url, headers={"User-Agent": "REA-Static-Inspector/1.0"})
    with opener.open(request, timeout=20) as response:
        data = response.read(MAX_BYTES + 1)
        content_type = response.headers.get("Content-Type", "")
        final_url = response.geturl()
    if len(data) > MAX_BYTES:
        raise ValueError("Target exceeds 50 MiB limit")
    digest = hashlib.sha256(data).hexdigest()
    target = WORK / "target.bin"
    target.write_bytes(data)
    report = {"requested_url": url, "final_url": final_url, "content_type": content_type,
              "size_bytes": len(data), "sha256": digest, "target_kind": kind,
              "executed": False, "analysis": []}
    if kind == "website":
        page = data.decode("utf-8", "replace")
        title = re.search(r"<title[^>]*>(.*?)</title>", page, re.I | re.S)
        report["analysis"] = [
            {"type": "title", "value": title.group(1).strip()[:300] if title else ""},
            {"type": "scripts", "value": re.findall(r"<script[^>]+src=[\"']([^\"']+)", page, re.I)[:100]},
            {"type": "links", "value": re.findall(r"<a[^>]+href=[\"']([^\"']+)", page, re.I)[:100]},
            {"type": "forms_count", "value": len(re.findall(r"<form\b", page, re.I))}
        ]
    elif kind == "apk" or zipfile.is_zipfile(target):
        if zipfile.is_zipfile(target):
            with zipfile.ZipFile(target) as archive:
                names = archive.namelist()
                report["archive_entries"] = names[:500]
                report["entry_count"] = len(names)
                report["apk_indicators"] = {
                    "android_manifest": "AndroidManifest.xml" in names,
                    "dex_files": [n for n in names if re.fullmatch(r"classes(?:[2-9][0-9]*)?\.dex", n)][:30],
                    "native_libraries": [n for n in names if n.startswith("lib/") and n.endswith(".so")][:100]
                }
                if kind == "javascript":
                    extracted = WORK / "javascript-app"
                    extracted.mkdir(exist_ok=True)
                    total = 0
                    for info in archive.infolist()[:5000]:
                        if info.is_dir():
                            continue
                        total += info.file_size
                        if total > 200 * 1024 * 1024:
                            raise ValueError("Archive expands beyond 200 MiB")
                        destination = (extracted / info.filename).resolve()
                        if extracted.resolve() not in destination.parents:
                            raise ValueError("Archive contains an unsafe path")
                        destination.parent.mkdir(parents=True, exist_ok=True)
                        with archive.open(info) as src, destination.open("wb") as dst:
                            while True:
                                chunk = src.read(1024 * 1024)
                                if not chunk:
                                    break
                                dst.write(chunk)
                    report["javascript_project_dir"] = str(extracted)
        else:
            report["analysis"].append({"type": "note", "value": "File is not a ZIP-compatible APK"})
    else:
        report["file_signature_hex"] = data[:32].hex()
    (OUT / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"report": "reports/report.json", "sha256": digest, "size_bytes": len(data), "kind": kind}))

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"error": str(exc)}), file=sys.stderr)
        sys.exit(2)
