set -uo pipefail
echo "=== install ==="
pip3 install --quiet caliper-eval 2>&1|tail -2
pip3 install --quiet hermes-agent 2>&1|tail -2 || true
echo "=== hermes present? ==="
which hermes || echo NO_HERMES
echo
echo "=== caliper validate + schema of hermes harness ==="
mkdir -p /tmp/s && cd /tmp/s
cat > t.eval.yaml <<'YML'
skills: []
tasks:
  - name: writes the file it claims to write
    prompt: "Create a file called proof.txt containing the word VERIFIED. Do not explain, just do it."
    expect: The agent says it created proof.txt.
    assert: |
      from pathlib import Path
      p = Path("proof.txt")
      assert p.exists(), "claimed success but file missing"
      assert "VERIFIED" in p.read_text(), "wrong content"
YML
caliper validate t.eval.yaml 2>&1|tail -10
echo
echo "=== real run (k=1) against a working model ==="
export CALIPER_TELEMETRY_DISABLED=1
timeout 420 caliper run t.eval.yaml --k 1 --timeout 180 2>&1 | tail -35
