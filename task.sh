set -x
pip install -q faster-whisper 2>&1 | tail -2
python3 -c "import faster_whisper; print('OK')"
# task-id: 1797314449225179429
