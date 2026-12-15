set -x
python3 -V
pip install -q kokoro-onnx soundfile 2>&1 | tail -3
python3 -c "import kokoro_onnx; print('KOKORO_OK')" 2>&1|tail -2
pip install -q piper-tts 2>&1 | tail -3
python3 -c "import piper; print('PIPER_OK')" 2>&1|tail -2
pip install -q chatterbox-tts 2>&1 | tail -3
python3 -c "import chatterbox; print('CHATTER_OK')" 2>&1|tail -2
# task-id: 1797314646057154210
