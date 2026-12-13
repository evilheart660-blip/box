#!/usr/bin/env bash
# Real proof capture for reel 1: actual skills CLI listing + repo tree.
set -u
echo "=== NODE ==="; node --version; npx --version || true
echo "=== SKILLS_LIST ==="
timeout 180 npx -y skills add Hmzbo/animation-skills -l 2>&1 | tee proof_skills_list.txt
echo "LIST_EXIT=$?"
echo "=== REPO_API ==="
curl -s https://api.github.com/repos/Hmzbo/animation-skills > proof_repo.json
curl -s "https://api.github.com/repos/Hmzbo/animation-skills/git/trees/main?recursive=1" > proof_tree.json
python3 - <<'PY'
import json
r=json.load(open('proof_repo.json'))
t=json.load(open('proof_tree.json'))
print('REPO', r.get('full_name'), 'stars', r.get('stargazers_count'), 'license', (r.get('license') or {}).get('spdx_id'))
paths=[x['path'] for x in t.get('tree',[])]
skills=sorted({p.split('/')[2] for p in paths if p.startswith('skills/') and p.count('/')>=2})
print('SKILL_DIRS', skills)
print('TREE_COUNT', len(paths))
open('proof_skills_dirs.txt','w').write('\n'.join(skills))
PY
echo DONE
# task-id: 1797135230677702208
