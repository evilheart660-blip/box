set -x
env | grep -icE 'HF_|HUGGING|CF_|GEMINI|TOGETHER|POLLINATIONS' || echo "no img env vars"
which curl jq identify convert ffprobe python3 || true
echo "=== POLLINATIONS legacy GET ==="
time curl -sS -m 90 -o p1.jpg -w "http=%{http_code} size=%{size_download} ct=%{content_type}\n" \
  "https://image.pollinations.ai/prompt/a%20red%20apple%20on%20a%20table?width=768&height=1365&nologo=true&seed=42"
file p1.jpg; head -c 300 p1.jpg | strings | head -5
echo "=== POLLINATIONS gen API ==="
curl -sS -m 30 -w "\nhttp=%{http_code}\n" "https://gen.pollinations.ai/image/models" | head -c 600
# task-id: 1796916046774688036
