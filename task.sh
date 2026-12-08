set -uo pipefail
W="${BOX_ROOT:-$GITHUB_WORKSPACE/work}"
cd "$W" || exit 9
exec bash reel2/task_full.sh
# task-id: 1796749444903021659
