set -uo pipefail
pip3 install --quiet caliper-eval 2>&1|tail -1
echo "=== hermes state in sandbox ==="
hermes --version 2>&1|head -3
ls ~/.hermes 2>/dev/null|head
grep -nE "^\s*(model|provider):|api_key|base_url" ~/.hermes/config.yaml 2>/dev/null|head -8
echo
mkdir -p /tmp/s && cd /tmp/s
cat > t.eval.yaml <<'YML'
skills: []
tasks:
  - name: writes the file it claims
    prompt: "Create a file called proof.txt containing the word VERIFIED."
    expect: The agent says it created proof.txt.
    assert: |
      from pathlib import Path
      p = Path("proof.txt")
      assert p.exists(), "claimed success but file missing"
YML
export CALIPER_TELEMETRY_DISABLED=1
echo "=== run with explicit hermes backend ==="
timeout 300 caliper run t.eval.yaml --k 1 --timeout 150 --model hermes:default 2>&1 | tail -30
