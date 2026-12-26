#!/usr/bin/env bash
set -uo pipefail
echo "== fetch Godot 4.4.1 =="
curl -sL --retry 3 -o /tmp/godot.zip https://github.com/godotengine/godot/releases/download/4.4.1-stable/Godot_v4.4.1-stable_linux.x86_64.zip
unzip -o -q /tmp/godot.zip -d /tmp/godot
G=$(find /tmp/godot -maxdepth 1 -name 'Godot_v*' -type f | head -1); chmod +x "$G"
echo "godot: $("$G" --version 2>&1 | tail -1)"
echo "== fetch tarball =="
W=$(mktemp -d); ok=0
for i in 1 2 3 4 5 6 7 8; do
  if curl -sL --retry 3 -o "$W/bu.tar.gz" https://codeload.github.com/evilheart660-blip/boxing-universe/tar.gz/refs/heads/master && tar -xzf "$W/bu.tar.gz" -C "$W" --strip-components=1; then ok=1; break; fi
  sleep 12
done
if [ "$ok" != 1 ]; then echo FETCH_FAILED; exit 1; fi
cd "$W"; mkdir -p 16_OPTIMIZATION/profiling
echo 'ZXh0ZW5kcyBTY2VuZVRyZWUKIyMgUGhhc2UgMTYgYmFzZWxpbmUgcHJvZmlsZXIuIFJlbmRlcnMgdGhlIGZpZ2h0IHNjZW5lIHVuZGVyIGEgcmVhbCBHTCBjb250ZXh0CiMjICh4dmZiICsgb3BlbmdsMywgbGx2bXBpcGUpIGFuZCBzYW1wbGVzIGVuZ2luZSBQZXJmb3JtYW5jZSBtb25pdG9ycyBhZnRlciBhCiMjIHdhcm0tdXAgd2luZG93LiBOdW1iZXJzIGdvIHRvIHN0ZG91dCBhcyBvbmUgUEVSRiBsaW5lIHNvIHRoZSBzYW5kYm94IGxvZyBjYW4KIyMgYmUgZ3JlcHBlZDsgbm90aGluZyBpcyB3cml0dGVuIHRvIHRoZSByZXBvIHRyZWUuCiMjICAgeHZmYi1ydW4gLWEgZ29kb3QgLS1wYXRoIC4gLS1yZW5kZXJpbmctZHJpdmVyIG9wZW5nbDMgXAojIyAgICAgLXMgcmVzOi8vMTZfT1BUSU1JWkFUSU9OL3Byb2ZpbGluZy9wcm9maWxlci5nZAoKY29uc3QgV0FSTVVQIDo9IDQwCmNvbnN0IFNBTVBMRVMgOj0gMTIwCgpmdW5jIF9pbml0aWFsaXplKCkgLT4gdm9pZDoKCWF3YWl0IHByb2Nlc3NfZnJhbWUKCXZhciBmaWdodCA9IGxvYWQoInJlczovL3NjZW5lcy9maWdodC50c2NuIikuaW5zdGFudGlhdGUoKQoJZmlnaHQucGxheWVyX3Byb2ZpbGUgPSBCeFJvc3Rlci5hbGwoKVswXS5kdXBsaWNhdGUoKQoJZmlnaHQuZW5lbXlfcHJvZmlsZSA9IEJ4Um9zdGVyLmFsbCgpWzVdLmR1cGxpY2F0ZSgpCglyb290LmFkZF9jaGlsZChmaWdodCkKCWlmIGZpZ2h0LnBsYXllciA9PSBudWxsOgoJCWZpZ2h0Ll9idWlsZCgpCglmaWdodC5waGFzZSA9ICJmaWdodCIKCWZvciBpIGluIFdBUk1VUDoKCQlhd2FpdCBwcm9jZXNzX2ZyYW1lCgl2YXIgZnBzIDo9IDAuMAoJdmFyIGRjIDo9IDAuMAoJdmFyIHByaW0gOj0gMC4wCgl2YXIgb2JqcyA6PSAwLjAKCXZhciBub2RlcyA6PSAwLjAKCWZvciBpIGluIFNBTVBMRVM6CgkJYXdhaXQgcHJvY2Vzc19mcmFtZQoJCWZwcyArPSBQZXJmb3JtYW5jZS5nZXRfbW9uaXRvcihQZXJmb3JtYW5jZS5USU1FX0ZQUykKCQlkYyArPSBQZXJmb3JtYW5jZS5nZXRfbW9uaXRvcihQZXJmb3JtYW5jZS5SRU5ERVJfVE9UQUxfRFJBV19DQUxMU19JTl9GUkFNRSkKCQlwcmltICs9IFBlcmZvcm1hbmNlLmdldF9tb25pdG9yKFBlcmZvcm1hbmNlLlJFTkRFUl9UT1RBTF9QUklNSVRJVkVTX0lOX0ZSQU1FKQoJCW9ianMgKz0gUGVyZm9ybWFuY2UuZ2V0X21vbml0b3IoUGVyZm9ybWFuY2UuUkVOREVSX1RPVEFMX09CSkVDVFNfSU5fRlJBTUUpCgkJbm9kZXMgKz0gUGVyZm9ybWFuY2UuZ2V0X21vbml0b3IoUGVyZm9ybWFuY2UuT0JKRUNUX05PREVfQ09VTlQpCgl2YXIgbiA6PSBmbG9hdChTQU1QTEVTKQoJcHJpbnQoIlBFUkYgZnBzPSUuMWYgZHJhd19jYWxscz0lLjBmIHByaW1pdGl2ZXM9JS4wZiBvYmplY3RzPSUuMGYgbm9kZXM9JS4wZiBzdGF0aWNfbWVtX21iPSUuMWYgdmlkZW9fbWVtX21iPSUuMWYiICUgWwoJCWZwcyAvIG4sIGRjIC8gbiwgcHJpbSAvIG4sIG9ianMgLyBuLCBub2RlcyAvIG4sCgkJUGVyZm9ybWFuY2UuZ2V0X21vbml0b3IoUGVyZm9ybWFuY2UuTUVNT1JZX1NUQVRJQykgLyAxMDQ4NTc2LjAsCgkJUGVyZm9ybWFuY2UuZ2V0X21vbml0b3IoUGVyZm9ybWFuY2UuUkVOREVSX1ZJREVPX01FTV9VU0VEKSAvIDEwNDg1NzYuMCwKCV0pCglwcmludCgiUEVSRl9CVURHRVQgdGFyZ2V0X2Zwcz02MCBkcmF3X2NhbGxzPD0xMjAgcHJpbWl0aXZlczw9NDAwMDAwIG5vZGVzPD0zMDAwIHZpZGVvX21lbV9tYjw9NjQiKQoJcXVpdCgwKQo=' | base64 -d > 16_OPTIMIZATION/profiling/drawcall_probe.gd
ls -la 16_OPTIMIZATION/profiling/
"$G" --headless --path "$PWD" --import >/dev/null 2>&1
echo "== tests =="
timeout 120 "$G" --headless --path "$PWD" -s res://15_QUALITY_ASSURANCE/functional_testing/test_runner.gd 2>&1 | grep -aE "^TEST FAIL|TEST SUMMARY|SCRIPT ERROR|Parse Error" | head -30
echo "test exit: ${PIPESTATUS[0]}"
echo "== profiler xvfb opengl3 =="
sudo apt-get install -y -qq xvfb >/dev/null 2>&1 || true
timeout 200 xvfb-run -a -s "-screen 0 1280x720x24" "$G" --path "$PWD" --rendering-driver opengl3 -s res://16_OPTIMIZATION/profiling/drawcall_probe.gd 2>&1 | grep -aE "DCPROBE|PERF|SCRIPT ERROR|Parse Error|ERROR: " | grep -avE "ALSA|is_inside_tree" | head -30
echo "== done =="
# task-id: 1798313176833118777
