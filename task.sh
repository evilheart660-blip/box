set -uo pipefail
echo "=== 1. install hermes-agent in sandbox ==="
curl -fsSL https://hermes-agent.nousresearch.com/install.sh -o /tmp/hinst.sh 2>&1 | tail -2
ls -la /tmp/hinst.sh 2>/dev/null && head -20 /tmp/hinst.sh
echo
echo "=== 2. caliper install ==="
pip3 install --quiet caliper-eval 2>&1 | tail -3
python3 -c "import caliper;print('caliper import OK')"
which caliper && caliper --version 2>&1|head -2
echo
echo "=== 3. eval spec validate ==="
mkdir -p /tmp/specs && cd /tmp/specs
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
      assert "VERIFIED" in p.read_text(), "wrong content"
YML
caliper validate t.eval.yaml 2>&1 | tail -12
