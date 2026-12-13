"""Run `python bootstrap_repo.py --zip` to unpack ALL files, tests, workflows & source ZIP."""
import sys, zipfile
from pathlib import Path

FILES = {
    "README.md": r"""# Autopilot 11-Agent AI Video Studio (Android APK + GitHub Box)

Autonomous AI Agent OS with Android APK, Encrypted Storage, Universal OAuth 2.1 MCP, Smart 5-Provider LLM Failover, Apple Motion Graphics & 2027-Proof `agent_vault/`.

## Zero-Terminal Setup
1. Upload `bootstrap_repo.py` & `.github/workflows/bootstrap_and_release.yml` to your GitHub repo.
2. Repo **Settings -> Actions -> General -> Workflow permissions** -> **Read and write permissions**.
3. *(Optional 0-prompt GitHub login)* Repo **Settings -> Secrets and variables -> Actions -> Variables** -> `GH_OAUTH_CLIENT_ID`.
4. **Actions -> Bootstrap, Test, Build APK & Release ZIP -> Run workflow**.
5. Download `app-release.apk` & `autopilot-video-studio.zip` from **Releases (`app-latest`)**.
""",
    ".gitignore": "config/\nworkspace/\n__pycache__/\n*.pyc\n.venv/\nmobile_app/.dart_tool/\nmobile_app/build/\n*.zip\n",
    "requirements.txt": "openai>=1.50.0\npydantic>=2.7.0\nmcp>=1.9.0,<2.0.0\nddgs>=9.0.0\nplaywright>=1.48.0\nhttpx>=0.27.0\nedge-tts>=6.1.12\npillow>=10.4.0\n",
    "core/__init__.py": "", "agents/__init__.py": "", "tools/__init__.py": "", "skills/__init__.py": "", "engines/__init__.py": "", "tests/__init__.py": "",

    ".github/workflows/build_apk.yml": r"""name: Build & Test APK + Release ZIP
on:
  push: {paths: ["mobile_app/**", "core/**", "agents/**", "tests/**"]}
  workflow_dispatch:
permissions: {contents: write}
jobs:
  ci-release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: {python-version: "3.11"}
      - uses: actions/setup-java@v4
        with: {distribution: "temurin", java-version: "17"}
      - uses: subosito/flutter-action@v2
        with: {channel: "stable"}
      - run: |
          pip install -r requirements.txt
          python -m compileall -q core agents tools skills engines main_orchestrator.py
          python -m unittest discover -s tests -v
          zip -r autopilot-video-studio.zip . -x ".git/*" "mobile_app/build/*" "mobile_app/.dart_tool/*" "config/*" "workspace/*"
      - working-directory: mobile_app
        run: |
          cp lib/main.dart /tmp/main.dart && cp pubspec.yaml /tmp/pubspec.yaml && cp test/widget_test.dart /tmp/widget_test.dart
          flutter create . --platforms=android --project-name autopilot_agent
          cp /tmp/pubspec.yaml pubspec.yaml && cp /tmp/main.dart lib/main.dart && cp /tmp/widget_test.dart test/widget_test.dart
          python3 -c 'from pathlib import Path; p=Path("android/app/src/main/AndroidManifest.xml"); p.write_text(p.read_text().replace("<application","<uses-permission android:name=\"android.permission.INTERNET\"/>\n<queries><intent><action android:name=\"android.intent.action.VIEW\"/><data android:scheme=\"https\"/></intent></queries>\n<application",1))'
          flutter pub get && flutter analyze && flutter test && flutter build apk --release --dart-define=GH_OAUTH_CLIENT_ID=${{ vars.GH_OAUTH_CLIENT_ID }}
      - uses: softprops/action-gh-release@v2
        with:
          tag_name: app-latest
          name: "Autopilot AI Agent APK + Source ZIP"
          files: |
            mobile_app/build/app/outputs/flutter-apk/app-release.apk
            autopilot-video-studio.zip
        env: {GITHUB_TOKEN: "${{ secrets.GITHUB_TOKEN }}"}
""",

    ".github/workflows/autonomous_agent.yml": r"""name: Autonomous AI Agent OS
on:
  schedule: [{cron: "*/30 * * * *"}]
  workflow_dispatch:
    inputs:
      mission_prompt: {description: "Topic, Command, or INSTALL_SKILL:owner/repo", required: false}
permissions: {contents: write}
jobs:
  run-agent-os:
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: {python-version: "3.11"}
      - run: |
          sudo apt-get update && sudo apt-get install -y ffmpeg
          pip install -r requirements.txt && playwright install chromium
      - env: {STUDIO_CONFIG_B64: "${{ secrets.STUDIO_CONFIG_B64 }}"}
        run: python -c "import os,base64,json,pathlib; b=os.getenv('STUDIO_CONFIG_B64',''); pathlib.Path('config').mkdir(exist_ok=True); [pathlib.Path('config',k).write_text(json.dumps(v)) for k,v in json.loads(base64.b64decode(b)).items()] if b else None"
      - env: {TELEGRAM_BOT_TOKEN: "${{ secrets.TELEGRAM_BOT_TOKEN }}", TELEGRAM_CHAT_ID: "${{ secrets.TELEGRAM_CHAT_ID }}"}
        run: |
          git config user.name "Autopilot-AI-Agent" && git config user.email "agent@users.noreply.github.com"
          PROMPT="${{ github.event.inputs.mission_prompt }}"
          if [[ "$PROMPT" == INSTALL_SKILL:* ]]; then
            python -c "from skills.skill_manager import install_github_skill; print(install_github_skill('${PROMPT#INSTALL_SKILL:}'))"
            git add agent_vault/ && git commit -m "feat(skill): installed" && git push
          elif [ -n "$PROMPT" ]; then
            python -c "from main_orchestrator import run_chief_pipeline; from core.autonomous_engine import archive_and_commit_to_github; ws=run_chief_pipeline('$PROMPT',auto_publish=True); print(archive_and_commit_to_github(ws.job_dir,ws.job_id))"
          else
            python -m agents.base_telegram_agent --once
            python -m core.autonomous_engine
          fi
      - if: failure() && secrets.TELEGRAM_BOT_TOKEN != '' && secrets.TELEGRAM_CHAT_ID != ''
        env: {TOK: "${{ secrets.TELEGRAM_BOT_TOKEN }}", CID: "${{ secrets.TELEGRAM_CHAT_ID }}"}
        run: curl -s -X POST "https://api.telegram.org/bot${TOK}/sendMessage" -d "chat_id=${CID}&text=Agent Failed: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"
""",

    "mobile_app/pubspec.yaml": r"""name: autopilot_agent
description: Native 11-Agent AI Video Studio APK
publish_to: "none"
version: 1.0.0+1
environment: {sdk: ">=3.3.0 <4.0.0"}
dependencies:
  flutter: {sdk: flutter}
  http: ^1.2.2
  crypto: ^3.0.6
  flutter_secure_storage: ^9.2.2
  url_launcher: ^6.3.1
  pinenacl: ^0.6.0
flutter: {uses-material-design: true}
""",

    "mobile_app/test/widget_test.dart": r"""import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:autopilot_agent/main.dart';
void main() {
  testWidgets('App renders 4 tabs', (WidgetTester t) async {
    await t.pumpWidget(const AutopilotAgentApp());
    expect(find.byType(NavigationBar), findsOneWidget);
    expect(find.text('API Keys'), findsOneWidget);
  });
}
""",

    "mobile_app/lib/main.dart": r"""import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';
import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:pinenacl/public.dart' show PublicKey, SealedBox;
import 'package:url_launcher/url_launcher.dart';

const String _bakedGhClientId = String.fromEnvironment('GH_OAUTH_CLIENT_ID', defaultValue: '');
const FlutterSecureStorage _vault = FlutterSecureStorage();
void main() => runApp(const AutopilotAgentApp());

class AutopilotAgentApp extends StatelessWidget {
  const AutopilotAgentApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Autopilot AI Agent', debugShowCheckedModeBanner: false,
        theme: ThemeData.dark(useMaterial3: true).copyWith(colorScheme: ColorScheme.fromSeed(seedColor: Colors.blueAccent, brightness: Brightness.dark)),
        home: const HomeShell(),
      );
}

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;
  String _ghClientId = _bakedGhClientId, _ghToken = '', _ghUser = '', _selectedRepo = '', _ghNote = '';
  List<String> _repos = [];
  Map<String, dynamic> _elTokens = {}, _mcpOAuth = {};
  String _elStatus = '⚪ Disconnected', _mcpStatus = '⚪ Disconnected', _tgChatId = '', _tgStatus = '⚪ Unverified', _actionLog = 'Ready.';
  final _mcpUrlCtrl = TextEditingController(), _tgTokenCtrl = TextEditingController(), _promptCtrl = TextEditingController(), _skillRepoCtrl = TextEditingController(), _missionTopicCtrl = TextEditingController(), _missionHoursCtrl = TextEditingController(text: '24');
  List<String> _mcpTools = [];
  List<dynamic> _recentRuns = [];
  final _llms = List.generate(5, (_) => {'url': TextEditingController(), 'model': TextEditingController(), 'key': TextEditingController()});
  final _llmMeta = List.generate(5, (i) => <String, dynamic>{'provider': 'Slot ${i + 1}', 'ctx': 0, 'max_out': 0, 'verified': false, 'status': '⚪ Unverified', 'models': <String>[]});

  @override
  void initState() { super.initState(); _loadSecure(); }

  Future<void> _loadSecure() async {
    try {
      final raw = await _vault.read(key: 'studio_secure_state');
      if (raw == null || raw.isEmpty) return;
      final d = jsonDecode(raw) as Map<String, dynamic>;
      setState(() {
        _ghClientId = (d['gh_cid'] ?? '').toString().isNotEmpty ? d['gh_cid'] : _bakedGhClientId;
        _ghToken = d['gh_token'] ?? ''; _ghUser = d['gh_user'] ?? ''; _selectedRepo = d['gh_repo'] ?? '';
        _repos = List<String>.from(d['gh_repos'] ?? []);
        _elTokens = Map<String, dynamic>.from(d['el_tokens'] ?? {}); _elStatus = d['el_status'] ?? '⚪ Disconnected';
        _mcpUrlCtrl.text = d['mcp_url'] ?? ''; _mcpOAuth = Map<String, dynamic>.from(d['mcp_oauth'] ?? {});
        _mcpTools = List<String>.from(d['mcp_tools'] ?? []); _mcpStatus = d['mcp_status'] ?? '⚪ Disconnected';
        _tgTokenCtrl.text = d['tg_token'] ?? ''; _tgChatId = d['tg_chat'] ?? ''; _tgStatus = d['tg_status'] ?? '⚪ Unverified';
        final list = (d['llms'] as List? ?? []);
        for (int i = 0; i < min(5, list.length); i++) {
          _llms[i]['url']!.text = list[i]['url'] ?? ''; _llms[i]['model']!.text = list[i]['model'] ?? ''; _llms[i]['key']!.text = list[i]['key'] ?? '';
          _llmMeta[i] = {...Map<String, dynamic>.from(list[i]['meta'] ?? _llmMeta[i]), 'models': <String>[]};
        }
      });
    } catch (_) {}
  }

  Future<void> _saveSecure() async {
    await _vault.write(key: 'studio_secure_state', value: jsonEncode({
      'gh_cid': _ghClientId, 'gh_token': _ghToken, 'gh_user': _ghUser, 'gh_repo': _selectedRepo, 'gh_repos': _repos,
      'el_tokens': _elTokens, 'el_status': _elStatus, 'mcp_url': _mcpUrlCtrl.text.trim(), 'mcp_oauth': _mcpOAuth, 'mcp_tools': _mcpTools, 'mcp_status': _mcpStatus,
      'tg_token': _tgTokenCtrl.text.trim(), 'tg_chat': _tgChatId, 'tg_status': _tgStatus,
      'llms': List.generate(5, (i) => {'url': _llms[i]['url']!.text.trim(), 'model': _llms[i]['model']!.text.trim(), 'key': _llms[i]['key']!.text.trim(), 'meta': Map<String, dynamic>.from(_llmMeta[i])..remove('models')}),
    }));
  }

  void _snack(String m) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));

  String _detectProvider(String url) {
    final u = url.toLowerCase();
    for (final e in {'groq.com': 'Groq', 'generativelanguage.googleapis': 'Google Gemini', 'openrouter.ai': 'OpenRouter', 'api.openai.com': 'OpenAI', 'cerebras.ai': 'Cerebras', 'together.xyz': 'Together', 'deepseek.com': 'DeepSeek'}.entries) {
      if (u.contains(e.key)) return e.value;
    }
    try { return Uri.parse(url).host; } catch (_) { return 'OpenAI-Compatible'; }
  }

  Future<void> _fetchModels(int i) async {
    final url = _llms[i]['url']!.text.trim().replaceAll(RegExp(r'/+$'), ''), key = _llms[i]['key']!.text.trim();
    if (url.isEmpty || key.isEmpty) { _snack('Base URL & API Key daalein.'); return; }
    try {
      final r = await http.get(Uri.parse('$url/models'), headers: {'Authorization': 'Bearer $key'});
      if (r.statusCode != 200) throw Exception('HTTP ${r.statusCode}');
      final list = (jsonDecode(r.body)['data'] ?? jsonDecode(r.body)['models'] ?? []) as List;
      final ids = list.map((m) => (m['id'] ?? m['name'] ?? '').toString()).where((s) => s.isNotEmpty).toList();
      setState(() { _llmMeta[i]['models'] = ids; if (_llms[i]['model']!.text.trim().isEmpty && ids.isNotEmpty) _llms[i]['model']!.text = ids.first; });
      _snack('🟢 ${ids.length} models detected!');
    } catch (e) { _snack('Fetch error: $e'); }
  }

  Future<void> _autoCheckLlm(int i) async {
    final url = _llms[i]['url']!.text.trim().replaceAll(RegExp(r'/+$'), ''), model = _llms[i]['model']!.text.trim(), key = _llms[i]['key']!.text.trim();
    if (url.isEmpty || model.isEmpty || key.isEmpty) { _snack('Base URL, Model & API Key daalein.'); return; }
    final prov = _detectProvider(url);
    setState(() => _llmMeta[i] = {..._llmMeta[i], 'provider': prov, 'status': '⏳ Checking limits & nonce...'});
    int ctxLen = 0, maxOut = 0;
    try {
      final mr = await http.get(Uri.parse('$url/models'), headers: {'Authorization': 'Bearer $key'});
      if (mr.statusCode == 200) {
        final raw = jsonDecode(mr.body);
        final m = ((raw['data'] ?? raw['models'] ?? []) as List).cast<Map<String, dynamic>>().firstWhere((x) => (x['id'] ?? x['name'] ?? '') == model, orElse: () => {});
        ctxLen = ((m['context_length'] ?? m['context_window'] ?? m['input_token_limit'] ?? m['max_context_tokens'] ?? 0) as num).toInt();
        final tp = m['top_provider'] as Map<String, dynamic>?;
        maxOut = ((m['max_output_tokens'] ?? m['output_token_limit'] ?? m['max_completion_tokens'] ?? tp?['max_completion_tokens'] ?? 0) as num).toInt();
      }
    } catch (_) {}
    final nonce = 'CHK_${100000 + Random().nextInt(899999)}';
    try {
      final sw = Stopwatch()..start();
      final res = await http.post(Uri.parse('$url/chat/completions'), headers: {'Authorization': 'Bearer $key', 'Content-Type': 'application/json'}, body: jsonEncode({'model': model, 'temperature': 0, 'max_tokens': 50, 'messages': [{'role': 'user', 'content': 'Return ONLY JSON: {"echo":"$nonce"}'}]}));
      sw.stop();
      if (res.statusCode == 200) {
        final j = jsonDecode(res.body);
        final ok = (j['choices']?[0]?['message']?['content'] ?? '').toString().contains(nonce);
        setState(() => _llmMeta[i] = {..._llmMeta[i], 'provider': prov, 'ctx': ctxLen, 'max_out': maxOut, 'verified': ok, 'status': ok ? '🟢 ONLINE | $prov (${j['model'] ?? model})\n📏 Ctx: ${ctxLen > 0 ? ctxLen : "API-hidden"} | Out: ${maxOut > 0 ? maxOut : "dynamic"} | ⚡ ${sw.elapsedMilliseconds}ms' : '🔴 Nonce mismatch'});
      } else { setState(() => _llmMeta[i] = {..._llmMeta[i], 'verified': false, 'status': '🔴 HTTP ${res.statusCode}'}); }
    } catch (e) { setState(() => _llmMeta[i] = {..._llmMeta[i], 'verified': false, 'status': '🔴 $e'}); }
    await _saveSecure();
  }

  Map<String, dynamic> _parseMcp(String body) {
    final t = body.trim();
    if (t.startsWith('{')) return jsonDecode(t);
    for (final l in LineSplitter.split(t)) {
      if (l.startsWith('data:') && l.substring(5).trim().startsWith('{')) return jsonDecode(l.substring(5).trim());
    }
    throw Exception('Invalid MCP response');
  }

  Future<Map<String, dynamic>> _runOAuth21Pkce(String resourceUrl) async {
    const redirectUri = 'http://127.0.0.1:8765/callback';
    final uri = Uri.parse(resourceUrl);
    String authSrv = '${uri.scheme}://${uri.host}';
    try {
      final prm = await http.get(Uri.parse('$authSrv/.well-known/oauth-protected-resource'));
      if (prm.statusCode == 200) {
        final l = jsonDecode(prm.body)['authorization_servers'] as List?;
        if (l != null && l.isNotEmpty) authSrv = l.first.toString().replaceAll(RegExp(r'/+$'), '');
      }
    } catch (_) {}
    final meta = jsonDecode((await http.get(Uri.parse('$authSrv/.well-known/oauth-authorization-server'))).body);
    if (meta['registration_endpoint'] == null) throw Exception('DCR unsupported');
    final reg = jsonDecode((await http.post(Uri.parse(meta['registration_endpoint']), headers: {'Content-Type': 'application/json'}, body: jsonEncode({'client_name': 'Autopilot APK', 'redirect_uris': [redirectUri], 'grant_types': ['authorization_code', 'refresh_token'], 'response_types': ['code'], 'token_endpoint_auth_method': 'none'}))).body);
    final rnd = Random.secure();
    final verifier = base64UrlEncode(List<int>.generate(48, (_) => rnd.nextInt(256))).replaceAll('=', '');
    final challenge = base64UrlEncode(sha256.convert(utf8.encode(verifier)).bytes).replaceAll('=', '');
    final state = base64UrlEncode(List<int>.generate(16, (_) => rnd.nextInt(256))).replaceAll('=', '');
    final srv = await HttpServer.bind(InternetAddress.loopbackIPv4, 8765);
    await launchUrl(Uri.parse(meta['authorization_endpoint']).replace(queryParameters: {'response_type': 'code', 'client_id': reg['client_id'], 'redirect_uri': redirectUri, 'code_challenge': challenge, 'code_challenge_method': 'S256', 'state': state}), mode: LaunchMode.externalApplication);
    String? code;
    await for (final req in srv.timeout(const Duration(seconds: 120))) {
      req.response.headers.contentType = ContentType.html; req.response.write('<h2>OAuth Connected! Return to App.</h2>'); await req.response.close();
      if (req.uri.queryParameters['state'] == state && req.uri.queryParameters['code'] != null) { code = req.uri.queryParameters['code']; break; }
    }
    await srv.close();
    if (code == null) throw Exception('OAuth timeout');
    final tok = jsonDecode((await http.post(Uri.parse(meta['token_endpoint']), body: {'grant_type': 'authorization_code', 'code': code, 'redirect_uri': redirectUri, 'client_id': reg['client_id'], 'code_verifier': verifier})).body);
    return {'access_token': tok['access_token'], 'refresh_token': tok['refresh_token'] ?? '', 'token_endpoint': meta['token_endpoint'], 'client_id': reg['client_id']};
  }

  Future<List<String>> _discoverMcpTools(String url, {String? bearer}) async {
    final h = {'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', if (bearer != null && bearer.isNotEmpty) 'Authorization': 'Bearer $bearer'};
    final d = await http.post(Uri.parse(url), headers: h, body: jsonEncode({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list', 'params': {}}));
    if (d.statusCode == 401) throw Exception('401_NEEDS_OAUTH');
    if (d.statusCode == 200) {
      final tools = _parseMcp(d.body)['result']?['tools'] as List?;
      if (tools != null) return tools.map((t) => t['name'].toString()).toList();
    }
    final init = await http.post(Uri.parse(url), headers: h, body: jsonEncode({'jsonrpc': '2.0', 'id': 1, 'method': 'initialize', 'params': {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 'AutopilotAPK', 'version': '1.0'}}}));
    if (init.statusCode == 401) throw Exception('401_NEEDS_OAUTH');
    if (init.statusCode >= 400) throw Exception('MCP init ${init.statusCode}');
    final sid = init.headers['mcp-session-id'];
    final sh = {...h, if (sid != null && sid.isNotEmpty) 'Mcp-Session-Id': sid};
    await http.post(Uri.parse(url), headers: sh, body: jsonEncode({'jsonrpc': '2.0', 'method': 'notifications/initialized'}));
    final list = await http.post(Uri.parse(url), headers: sh, body: jsonEncode({'jsonrpc': '2.0', 'id': 2, 'method': 'tools/list', 'params': {}}));
    return (_parseMcp(list.body)['result']?['tools'] as List? ?? []).map((t) => t['name'].toString()).toList();
  }

  Future<void> _connectElevenLabs() async {
    setState(() => _elStatus = '⏳ Connecting ElevenLabs...');
    try {
      _elTokens = await _runOAuth21Pkce('https://api.elevenlabs.io/v1/mcp');
      final tools = await _discoverMcpTools('https://api.elevenlabs.io/v1/mcp', bearer: _elTokens['access_token']);
      setState(() => _elStatus = '🟢 VERIFIED (${tools.length} tools)');
      await _saveSecure();
    } catch (e) { setState(() => _elStatus = '🔴 $e'); }
  }

  Future<void> _connectUniversalMcp() async {
    final url = _mcpUrlCtrl.text.trim();
    if (url.isEmpty) return;
    setState(() => _mcpStatus = '⏳ Connecting MCP...');
    try {
      List<String> tools;
      try { tools = await _discoverMcpTools(url, bearer: _mcpOAuth['access_token']); }
      catch (e) {
        if (e.toString().contains('401_NEEDS_OAUTH')) { _mcpOAuth = await _runOAuth21Pkce(url); tools = await _discoverMcpTools(url, bearer: _mcpOAuth['access_token']); }
        else { rethrow; }
      }
      setState(() { _mcpTools = tools; _mcpStatus = '🟢 VERIFIED (${tools.length} tools)'; });
      await _saveSecure();
    } catch (e) { setState(() => _mcpStatus = '🔴 $e'); }
  }

  Future<void> _connectGitHub() async {
    if (_ghClientId.isEmpty) {
      final ctrl = TextEditingController();
      final entered = await showDialog<String>(context: context, builder: (ctx) => AlertDialog(
        title: const Text('1-Time GitHub OAuth Client ID'),
        content: TextField(controller: ctrl, decoration: const InputDecoration(hintText: 'Ov23li... (Enable Device Flow ON)')),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')), FilledButton(onPressed: () => Navigator.pop(ctx, ctrl.text.trim()), child: const Text('Go'))],
      ));
      if (entered == null || entered.isEmpty) return;
      _ghClientId = entered;
    }
    try {
      final flow = jsonDecode((await http.post(Uri.parse('https://github.com/login/device/code'), headers: {'Accept': 'application/json'}, body: {'client_id': _ghClientId, 'scope': 'repo workflow'})).body);
      if (flow['device_code'] == null) throw Exception(flow.toString());
      await Clipboard.setData(ClipboardData(text: flow['user_code']));
      setState(() => _ghNote = 'Code ${flow['user_code']} copied! Browser mein Authorize karein...');
      await launchUrl(Uri.parse(flow['verification_uri']), mode: LaunchMode.externalApplication);
      for (int i = 0; i < 36; i++) {
        await Future.delayed(Duration(seconds: (flow['interval'] ?? 5) as int));
        final tj = jsonDecode((await http.post(Uri.parse('https://github.com/login/oauth/access_token'), headers: {'Accept': 'application/json'}, body: {'client_id': _ghClientId, 'device_code': flow['device_code'], 'grant_type': 'urn:ietf:params:oauth:grant-type:device_code'})).body);
        if (tj['access_token'] != null) {
          _ghToken = tj['access_token'];
          final h = {'Authorization': 'Bearer $_ghToken', 'Accept': 'application/vnd.github+json'};
          final u = await http.get(Uri.parse('https://api.github.com/user'), headers: h);
          final list = (jsonDecode((await http.get(Uri.parse('https://api.github.com/user/repos?sort=updated&per_page=30'), headers: h)).body) as List).map((e) => e['full_name'].toString()).toList();
          setState(() { _ghUser = '${jsonDecode(u.body)['login']} (${u.headers['x-oauth-scopes']})'; _repos = list; if (_selectedRepo.isEmpty && list.isNotEmpty) _selectedRepo = list.first; _ghNote = ''; });
          await _saveSecure(); return;
        }
      }
    } catch (e) { setState(() => _ghNote = 'Failed: $e'); }
  }

  Future<void> _verifyTelegram() async {
    final tok = _tgTokenCtrl.text.trim();
    try {
      final j = jsonDecode((await http.get(Uri.parse('https://api.telegram.org/bot$tok/getMe'))).body);
      if (j['ok'] == true) {
        setState(() => _tgStatus = '🟢 VERIFIED (@${j['result']['username']})');
        final list = (jsonDecode((await http.get(Uri.parse('https://api.telegram.org/bot$tok/getUpdates?limit=10'))).body)['result'] as List? ?? []);
        if (list.isNotEmpty && _tgChatId.isEmpty) _tgChatId = list.last['message']?['chat']?['id']?.toString() ?? '';
      } else { setState(() => _tgStatus = '🔴 Rejected'); }
    } catch (e) { setState(() => _tgStatus = '🔴 $e'); }
    await _saveSecure();
  }

  Future<void> _syncSecrets() async {
    await _saveSecure();
    if (_selectedRepo.isEmpty || _ghToken.isEmpty) { _snack('GitHub connect karein.'); return; }
    try {
      final bundle = {
        'llm_providers.json': List.generate(5, (i) => {'name': _llmMeta[i]['provider'], 'base_url': _llms[i]['url']!.text.trim(), 'model': _llms[i]['model']!.text.trim(), 'api_key': _llms[i]['key']!.text.trim(), 'verified': _llmMeta[i]['verified'] == true, 'enabled': _llms[i]['key']!.text.trim().isNotEmpty}),
        'mcp_servers.json': _mcpUrlCtrl.text.trim().isEmpty ? [] : [{'name': 'Universal MCP', 'url': _mcpUrlCtrl.text.trim(), 'oauth': _mcpOAuth, 'enabled': true, 'tools': _mcpTools.map((n) => {'name': n}).toList()}],
        if (_elTokens.isNotEmpty) 'elevenlabs_plugin.json': _elTokens,
        'tokens_vault.json': {'TELEGRAM_BOT_TOKEN': _tgTokenCtrl.text.trim(), 'TELEGRAM_CHAT_ID': _tgChatId},
      };
      final h = {'Authorization': 'Bearer $_ghToken', 'Accept': 'application/vnd.github+json'};
      final pk = jsonDecode((await http.get(Uri.parse('https://api.github.com/repos/$_selectedRepo/actions/secrets/public-key'), headers: h)).body);
      final sealed = SealedBox(PublicKey(Uint8List.fromList(base64Decode(pk['key']))));
      Future<void> put(String k, String v) async => http.put(Uri.parse('https://api.github.com/repos/$_selectedRepo/actions/secrets/$k'), headers: {...h, 'Content-Type': 'application/json'}, body: jsonEncode({'encrypted_value': base64Encode(sealed.encrypt(Uint8List.fromList(utf8.encode(v)))), 'key_id': pk['key_id']}));
      await put('STUDIO_CONFIG_B64', base64Encode(utf8.encode(jsonEncode(bundle))));
      if (_tgTokenCtrl.text.trim().isNotEmpty) await put('TELEGRAM_BOT_TOKEN', _tgTokenCtrl.text.trim());
      if (_tgChatId.isNotEmpty) await put('TELEGRAM_CHAT_ID', _tgChatId);
      _snack('🟢 Encrypted Sync Complete -> $_selectedRepo');
    } catch (e) { _snack('Sync Error: $e'); }
  }

  Future<void> _dispatch(String promptInput) async {
    if (_selectedRepo.isEmpty || _ghToken.isEmpty) { _snack('GitHub connect karein.'); return; }
    final r = await http.post(Uri.parse('https://api.github.com/repos/$_selectedRepo/actions/workflows/autonomous_agent.yml/dispatches'), headers: {'Authorization': 'Bearer $_ghToken', 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json'}, body: jsonEncode({'ref': 'main', 'inputs': {'mission_prompt': promptInput}}));
    setState(() => _actionLog = r.statusCode == 204 ? '🚀 Started: $promptInput' : '❌ ${r.statusCode}');
    final runs = await http.get(Uri.parse('https://api.github.com/repos/$_selectedRepo/actions/runs?per_page=5'), headers: {'Authorization': 'Bearer $_ghToken', 'Accept': 'application/vnd.github+json'});
    if (runs.statusCode == 200) setState(() => _recentRuns = jsonDecode(runs.body)['workflow_runs'] ?? []);
  }

  Future<void> _addMission() async {
    if (_selectedRepo.isEmpty || _ghToken.isEmpty) return;
    final h = {'Authorization': 'Bearer $_ghToken', 'Accept': 'application/vnd.github+json'};
    final api = 'https://api.github.com/repos/$_selectedRepo/contents/agent_vault/goals/schedules.json';
    final cur = await http.get(Uri.parse(api), headers: h);
    Map<String, dynamic> doc = {'missions': []}; String? sha;
    if (cur.statusCode == 200) { final j = jsonDecode(cur.body); sha = j['sha']; doc = jsonDecode(utf8.decode(base64Decode((j['content'] as String).replaceAll('\n', '')))); }
    (doc['missions'] as List).add({'id': 'mission_${(doc['missions'] as List).length + 1}', 'topic_rule': _missionTopicCtrl.text.trim(), 'interval_hours': int.tryParse(_missionHoursCtrl.text.trim()) ?? 24, 'platforms': ['youtube', 'instagram'], 'auto_publish': true, 'enabled': true, 'last_run_utc': null});
    await http.put(Uri.parse(api), headers: {...h, 'Content-Type': 'application/json'}, body: jsonEncode({'message': 'feat: mission', 'content': base64Encode(utf8.encode(jsonEncode(doc))), if (sha != null) 'sha': sha}));
    _snack('🤖 Mission Saved!');
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      ListView(padding: const EdgeInsets.all(16), children: [
        const Text('🤖 Base Agent & Apple Motion Box', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        TextField(controller: _promptCtrl, decoration: const InputDecoration(labelText: 'Reel Topic / Command', border: OutlineInputBorder())),
        const SizedBox(height: 8),
        FilledButton.icon(onPressed: () => _dispatch(_promptCtrl.text.trim()), icon: const Icon(Icons.rocket_launch), label: const Text('Run on GitHub Box & Auto-Commit')),
        Text(_actionLog, style: const TextStyle(color: Colors.lightBlueAccent)),
        const Divider(height: 24),
        const Text('🗓️ Daily Autonomous Mission', style: TextStyle(fontWeight: FontWeight.bold)),
        TextField(controller: _missionTopicCtrl, decoration: const InputDecoration(labelText: 'Daily Topic Rule')),
        TextField(controller: _missionHoursCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Interval (Hours)')),
        ElevatedButton(onPressed: _addMission, child: const Text('Activate Autonomous Mission')),
        ..._recentRuns.map((r) => ListTile(title: Text('${r['name']} (${r['status']})'), subtitle: Text('${r['conclusion'] ?? 'running'}'), trailing: IconButton(icon: const Icon(Icons.open_in_new), onPressed: () => launchUrl(Uri.parse(r['html_url']))))),
      ]),
      ListView(padding: const EdgeInsets.all(16), children: [
        const Text('🔑 5-Provider Smart LLM Failover', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        ...List.generate(5, (i) => Card(child: ExpansionTile(
          title: Text('Slot ${i + 1}: ${_llmMeta[i]['provider']}'),
          subtitle: Text(_llmMeta[i]['status'], style: const TextStyle(fontSize: 12)),
          children: [Padding(padding: const EdgeInsets.all(10), child: Column(children: [
            TextField(controller: _llms[i]['url'], decoration: const InputDecoration(labelText: 'Base URL')),
            TextField(controller: _llms[i]['key'], obscureText: true, decoration: const InputDecoration(labelText: 'API Key')),
            if ((_llmMeta[i]['models'] as List).isNotEmpty) DropdownButtonFormField<String>(
              isExpanded: true,
              value: (_llmMeta[i]['models'] as List<String>).contains(_llms[i]['model']!.text) ? _llms[i]['model']!.text : (_llmMeta[i]['models'] as List<String>).first,
              items: (_llmMeta[i]['models'] as List<String>).map((m) => DropdownMenuItem(value: m, child: Text(m, overflow: TextOverflow.ellipsis))).toList(),
              onChanged: (v) => setState(() => _llms[i]['model']!.text = v ?? ''),
              decoration: const InputDecoration(labelText: 'Detected Models'),
            ),
            TextField(controller: _llms[i]['model'], decoration: const InputDecoration(labelText: 'Model Name')),
            Row(children: [
              Expanded(child: OutlinedButton(onPressed: () => _fetchModels(i), child: const Text('🔍 Fetch Models'))),
              const SizedBox(width: 8),
              Expanded(child: FilledButton(onPressed: () => _autoCheckLlm(i), child: const Text('🧪 Auto-Detect & Check'))),
            ]),
          ]))],
        ))),
        const Divider(height: 20),
        Text('📲 Telegram ($_tgStatus)', style: const TextStyle(fontWeight: FontWeight.bold)),
        TextField(controller: _tgTokenCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Telegram Bot Token')),
        if (_tgChatId.isNotEmpty) Text('🔒 Chat ID: $_tgChatId'),
        ElevatedButton(onPressed: _verifyTelegram, child: const Text('🧪 Verify Bot & Detect Chat ID')),
        FilledButton.icon(onPressed: _syncSecrets, icon: const Icon(Icons.cloud_upload), label: const Text('☁️ Encrypt & Sync ALL Keys to GitHub')),
      ]),
      ListView(padding: const EdgeInsets.all(16), children: [
        const Text('🐙 GitHub Plugin (1-Click OAuth)', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
        Text(_ghUser.isEmpty ? '⚪ Disconnected' : '🟢 $_ghUser'),
        ElevatedButton.icon(onPressed: _connectGitHub, icon: const Icon(Icons.login), label: const Text('🔗 Connect GitHub (OAuth)')),
        if (_ghNote.isNotEmpty) Text(_ghNote, style: const TextStyle(color: Colors.amber)),
        if (_repos.isNotEmpty) DropdownButtonFormField<String>(value: _repos.contains(_selectedRepo) ? _selectedRepo : _repos.first, items: _repos.map((r) => DropdownMenuItem(value: r, child: Text(r))).toList(), onChanged: (v) async { setState(() => _selectedRepo = v ?? ''); await _saveSecure(); }),
        const Divider(height: 24),
        Text('🎙️ ElevenLabs Plugin ($_elStatus)', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
        ElevatedButton.icon(onPressed: _connectElevenLabs, icon: const Icon(Icons.mic), label: const Text('🔑 Connect ElevenLabs (OAuth)')),
        const Divider(height: 24),
        Text('🔌 Universal MCP ($_mcpStatus)', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
        TextField(controller: _mcpUrlCtrl, decoration: const InputDecoration(labelText: 'Composio / Any MCP URL')),
        ElevatedButton.icon(onPressed: _connectUniversalMcp, icon: const Icon(Icons.bolt), label: const Text('🔗 Auto-OAuth & Discover MCP Tools')),
        if (_mcpTools.isNotEmpty) Text('Tools: ${_mcpTools.join(", ")}', style: const TextStyle(fontSize: 12)),
      ]),
      ListView(padding: const EdgeInsets.all(16), children: [
        const Text('🎨 Install Any GitHub Skill', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
        TextField(controller: _skillRepoCtrl, decoration: const InputDecoration(labelText: 'Repo (e.g. remotion-dev/remotion)')),
        FilledButton(onPressed: () => _dispatch('INSTALL_SKILL:${_skillRepoCtrl.text.trim()}'), child: const Text('Install Skill in GitHub Box')),
        const Divider(height: 24),
        ElevatedButton(onPressed: () { if (_selectedRepo.isNotEmpty) launchUrl(Uri.parse('https://github.com/$_selectedRepo/tree/main/agent_vault')); }, child: const Text('Open agent_vault/ Reels & .md Memory')),
      ]),
    ];
    return Scaffold(
      appBar: AppBar(title: const Text('Autopilot AI Agent')),
      body: pages[_tab],
      bottomNavigationBar: NavigationBar(selectedIndex: _tab, onDestinationSelected: (i) => setState(() => _tab = i), destinations: const [
        NavigationDestination(icon: Icon(Icons.smart_toy), label: 'Agent'),
        NavigationDestination(icon: Icon(Icons.key), label: 'API Keys'),
        NavigationDestination(icon: Icon(Icons.extension), label: 'Plugins/MCP'),
        NavigationDestination(icon: Icon(Icons.folder), label: 'Skills/Vault'),
      ]),
    );
  }
}
""",

    "core/llm.py": r"""import json, time
from pathlib import Path
from typing import Callable, Dict, List, Optional, Type, TypeVar
from openai import OpenAI
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)
CONFIG_PATH = Path("config/llm_providers.json")

def load_providers() -> List[Dict]:
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8")) if CONFIG_PATH.exists() else []

def _extract_json(raw: str) -> str:
    raw = raw.strip()
    if "```" in raw:
        for p in raw.split("```"):
            c = p.lstrip("json").strip()
            if c.startswith("{") and c.endswith("}"): return c
    s, e = raw.find("{"), raw.rfind("}")
    return raw[s:e+1] if s != -1 and e != -1 else raw

def generate_structured(prompt: str, schema: Type[T], system_instruction: str = "Autonomous agent.", temperature: float = 0.4, retries_per_provider: int = 3, on_event: Optional[Callable[[str], None]] = None, client_factory: Optional[Callable[[Dict], OpenAI]] = None) -> T:
    providers = [p for p in load_providers() if p.get("enabled", True) and p.get("api_key")]
    if not providers: raise RuntimeError("No LLM keys configured.")
    providers.sort(key=lambda x: (0 if x.get("verified", True) else 1))
    full_prompt = f"{prompt}\n\nSTRICTLY return ONLY JSON matching:\n{json.dumps(schema.model_json_schema(), indent=2)}"
    errs = []
    for idx, p in enumerate(providers, 1):
        client = client_factory(p) if client_factory else OpenAI(api_key=p["api_key"], base_url=p["base_url"], timeout=60.0)
        for att in range(1, retries_per_provider + 1):
            try:
                kw = {"model": p["model"], "temperature": temperature, "messages": [{"role": "system", "content": system_instruction}, {"role": "user", "content": full_prompt}]}
                try: resp = client.chat.completions.create(**kw, response_format={"type": "json_object"})
                except Exception as fe:
                    if "400" in str(fe) or "response_format" in str(fe).lower(): resp = client.chat.completions.create(**kw)
                    else: raise
                parsed = schema.model_validate_json(_extract_json(resp.choices[0].message.content or ""))
                if on_event: on_event(f"LLM OK Slot {idx} ({p.get('name', 'LLM')}) attempt {att}")
                return parsed
            except Exception as e:
                errs.append(f"Slot {idx}.{att}: {e}")
                if att < retries_per_provider: time.sleep(0.1 if client_factory else 1.5 * att)
    raise RuntimeError("All 5 LLM slots failed:\n" + "\n".join(errs[-5:]))
""",

    "core/workspace.py": r"""import json, uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

class SharedWorkspace:
    SUBDIRS = ["01_trends", "02_research", "03_factcheck", "04_script", "05_storyboard", "06_assets", "07_audio", "08_video", "09_publish"]
    def __init__(self, root: Path = Path("workspace"), job_id: Optional[str] = None):
        self.job_id = job_id or f"job_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:5]}"
        self.job_dir = root / "jobs" / self.job_id
        for s in self.SUBDIRS: (self.job_dir / s).mkdir(parents=True, exist_ok=True)
        self.state_file, self.sources_file, self.audit_file = self.job_dir / "00_state.json", self.job_dir / "sources.json", self.job_dir / "audit_log.json"
        if not self.state_file.exists(): self.write_json(self.state_file, {"job_id": self.job_id, "status": "INIT", "completed_steps": [], "retries": {}})
        if not self.sources_file.exists(): self.write_json(self.sources_file, {"sources": []})
        if not self.audit_file.exists(): self.write_json(self.audit_file, {"events": []})
    def path(self, rel: str) -> Path: return self.job_dir / rel
    @staticmethod
    def read_json(p: Path) -> Dict[str, Any]: return json.loads(p.read_text(encoding="utf-8"))
    @staticmethod
    def write_json(p: Path, d: Any) -> Path:
        p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(d, indent=2, ensure_ascii=False), encoding="utf-8"); return p
    def get_state(self) -> Dict[str, Any]: return self.read_json(self.state_file)
    def update_state(self, **kw) -> Dict[str, Any]:
        st = self.get_state(); st.update(kw); self.write_json(self.state_file, st); return st
    def add_sources(self, items: List[Dict[str, Any]]) -> None:
        d = self.read_json(self.sources_file); seen = {x.get("url") for x in d["sources"]}
        for it in items:
            if it.get("url") and it["url"] not in seen: d["sources"].append(it); seen.add(it["url"])
        self.write_json(self.sources_file, d)
    def log(self, agent: str, action: str, detail: str = "") -> None:
        d = self.read_json(self.audit_file); d["events"].append({"ts": datetime.now(timezone.utc).isoformat(), "agent": agent, "action": action, "detail": detail}); self.write_json(self.audit_file, d)
""",

    "core/mcp_client.py": r"""import asyncio, json
from pathlib import Path
from typing import Any, Dict, List, Optional
import httpx

MCP_CONFIG_PATH = Path("config/mcp_servers.json")

def load_mcp_servers() -> List[Dict[str, Any]]:
    return json.loads(MCP_CONFIG_PATH.read_text(encoding="utf-8")) if MCP_CONFIG_PATH.exists() else []

def _auth_headers(srv: Dict[str, Any], servers: List[Dict[str, Any]]) -> Dict[str, str]:
    oauth = srv.get("oauth") or {}
    tok, ref = oauth.get("access_token") or "", oauth.get("refresh_token") or ""
    if ref and oauth.get("token_endpoint") and oauth.get("client_id"):
        try:
            r = httpx.post(oauth["token_endpoint"], data={"grant_type": "refresh_token", "refresh_token": ref, "client_id": oauth["client_id"]}, timeout=15)
            if r.status_code == 200 and r.json().get("access_token"):
                oauth["access_token"] = r.json()["access_token"]
                if r.json().get("refresh_token"): oauth["refresh_token"] = r.json()["refresh_token"]
                srv["oauth"] = oauth; MCP_CONFIG_PATH.write_text(json.dumps(servers, indent=2), encoding="utf-8"); tok = oauth["access_token"]
        except Exception: pass
    if tok: return {"Authorization": tok if tok.startswith("Bearer ") else f"Bearer {tok}"}
    return {"Authorization": srv["auth_header"]} if srv.get("auth_header") else {}

async def _run_mcp(url: str, headers: Optional[dict], tool_name: Optional[str] = None, args: Optional[dict] = None):
    from mcp import ClientSession
    try: from mcp.client.streamable_http import streamablehttp_client
    except ImportError: from mcp.client.streamable_http import streamable_http_client as streamablehttp_client
    async with streamablehttp_client(url, headers=headers or {}) as (r, w, _):
        async with ClientSession(r, w) as session:
            await session.initialize()
            if tool_name is None: return [{"name": t.name} for t in (await session.list_tools()).tools]
            res = await session.call_tool(tool_name, arguments=args or {})
            return [getattr(c, "text", str(c)) for c in res.content]

def call_mcp_tool_by_keyword(keyword: str, arguments: Dict[str, Any]) -> Optional[str]:
    servers = load_mcp_servers()
    for srv in servers:
        if not srv.get("enabled", True): continue
        headers = _auth_headers(srv, servers)
        tools = srv.get("tools") or asyncio.run(_run_mcp(srv["url"], headers))
        for tool in tools:
            name = tool["name"] if isinstance(tool, dict) else str(tool)
            if keyword.lower() in name.lower():
                return "\n".join(asyncio.run(_run_mcp(srv["url"], headers, name, arguments)))
    return None
""",

    "core/verifiers.py": r"""import json, re, subprocess
from pathlib import Path
from typing import Tuple
import httpx

def verify_render(video_path: Path, expected_audio_sec: float) -> Tuple[bool, str, dict]:
    if not video_path.exists() or video_path.stat().st_size < 250_000: return False, "Video missing/<250KB.", {}
    probe = subprocess.run(["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", str(video_path)], capture_output=True, text=True)
    if probe.returncode != 0: return False, f"FFprobe failed: {probe.stderr}", {}
    meta = json.loads(probe.stdout); streams = meta.get("streams", []); types = {s.get("codec_type") for s in streams}
    if not {"video", "audio"}.issubset(types): return False, f"Missing streams: {types}", meta
    duration = float(meta["format"]["duration"])
    if expected_audio_sec > 0 and abs(duration - expected_audio_sec) > 2.5: return False, "A/V duration mismatch", meta
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video_path), "-f", "null", "-"], capture_output=True, text=True)
    if dec.returncode != 0 or dec.stderr.strip(): return False, f"Corrupt frames: {dec.stderr[:250]}", {}
    vol = subprocess.run(["ffmpeg", "-i", str(video_path), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
    m = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", vol.stderr)
    mean_db = float(m.group(1)) if m else -99.0
    if mean_db < -60.0: return False, f"Silent audio ({mean_db} dB)", {}
    blk = subprocess.run(["ffmpeg", "-i", str(video_path), "-vf", "blackdetect=d=1.0:pix_th=0.10", "-f", "null", "-"], capture_output=True, text=True)
    black_secs = sum(float(x) for x in re.findall(r"black_duration:([\d.]+)", blk.stderr))
    if black_secs > duration * 0.8: return False, f"Black screen ({black_secs:.1f}s)", {}
    v = next(s for s in streams if s["codec_type"] == "video")
    return True, "4-Layer Verified OK", {"size_mb": round(video_path.stat().st_size / 1048576, 2), "duration_sec": round(duration, 2), "res": f"{v.get('width')}x{v.get('height')}", "db": mean_db}

def verify_live_url(url: str) -> Tuple[bool, str]:
    if not url or not url.startswith("http"): return False, "Invalid URL"
    try: r = httpx.get(url, timeout=15, follow_redirects=True); return (r.status_code < 400), f"HTTP {r.status_code}"
    except Exception as e: return False, str(e)
""",

    "core/vault.py": r"""import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

VAULT_ROOT = Path("agent_vault")

def init_agent_vault() -> Path:
    for d in ["agents", "comms", "goals", "memory/topics", "memory/playbooks", "skills/custom", "repos", "arsenal", "reels"]:
        (VAULT_ROOT / d).mkdir(parents=True, exist_ok=True)
    m = VAULT_ROOT / "MANIFEST.md"
    if not m.exists(): m.write_text("# Agent Vault (2027-Proof Autonomous OS)\n\n- `agents/`, `comms/`, `goals/`, `memory/`, `skills/`, `repos/`, `arsenal/` (116 items), `reels/`\n", encoding="utf-8")
    for aid, desc in {"00_base_liaison": "Telegram/APK", "01_chief_manager": "Orchestration", "02_trend_scout": "Trends", "03_deep_research": "Research", "04_fact_checker": "Fact-Check", "05_scriptwriter": "Hindi Scripts", "06_storyboarder": "Apple Motion", "07_asset_scout": "Visuals", "08_voice_prod": "ElevenLabs OAuth", "09_video_editor": "Video Render", "10_seo_publisher": "SEO & Publish"}.items():
        p = VAULT_ROOT / "agents" / f"{aid}.md"
        if not p.exists(): p.write_text(f"# {aid}\n\n**Role:** {desc}\n\n## Learned Notes\n", encoding="utf-8")
    arsenal: Dict[str, Any] = {
        "01_apple_motion_presets.json": {"count": 15, "presets": ["apple_spring_reveal", "dynamic_island_pill", "bento_glass_card", "kinetic_big_number", "mesh_aurora_bg", "word_highlight_caption", "specular_sweep", "depth_blur_transition", "split_comparison_slide", "minimal_lower_third", "floating_quote_dock", "progress_pill_bar", "callout_zoom_lens", "icon_pop_sequence", "endcard_pulse_cta"]},
        "02_viral_hooks_hindi.json": {"count": 15, "hooks": ["99% log yeh galti aaj bhi kar rahe hain...", "Agle 45 second aapke paise bacha sakte hain!", "Is ek secret ki wajah se sab badal gaya...", "Agar aap bhi yeh use karte hain toh turant ruk jaiye!", "Pehle aur ab mein zameen aasman ka farq dekhiye...", "Kisi ne aapko iske peeche ka asli sach nahi bataya...", "Sirf 3 step aur poora game change...", "Yeh chhoti si setting account secure kar sakti hai...", "Aaj ke baad aap is cheez ko pehle jaise nahi dekhenge...", "Logon ne socha tha impossible hai, par...", "Ek number jo har kisi ko chaunka dega...", "Kya aap jaante hain asli reason?", "Galti se bhi yeh link mat chhedna...", "2026 mein sabse bada shift abhi shuru hua hai...", "Ek minute ke andar poora breakdown samjhiye..."]},
        "03_editing_transitions_sfx.json": {"count": 12, "rules": ["-14 LUFS", "Music -20dB", "Whoosh -80ms", "Pop Island", "Bass 0s", "30/60fps CFR", "Safe top 180 bottom 320", "Ken Burns 1.08", "XFADE 0.35s", "1080x1920 H264", "AAC 192k", "Faststart"]},
        "04_research_sources_india.json": {"count": 12, "tiers": ["pib.gov.in", "rbi.org.in", "sebi.gov.in", "isro.gov.in", "npci.org.in", "reuters.com", "arxiv.org", "github.com", "trends.google.com", "wikipedia.org", "commons.wikimedia.org", "news.ycombinator.com"]},
        "05_factcheck_guardrails.json": {"count": 10, "rules": ["2 sources numeric", "No rumors", "Date check", "Claim ID binding", "Disclaimer", "CC0/CC-BY", "No fake URL", "No distortion", "INR/USD check", "Min 75% pass"]},
        "06_voice_ssml_styles.json": {"count": 10, "profiles": ["tech_crisp", "doc_deep", "urgent_alert", "calm_story", "myth_buster", "pause_short", "pause_dramatic", "emphasis_number", "hinglish_natural", "outro_warm"]},
        "07_seo_thumbnail_formulas.json": {"count": 12, "formulas": ["Title<=55", "4-word thumb", "7:1 contrast", "Keyword lines 1-2", "Pinned credits", "5-8 tags", "Peak IST", "Echo hook", "No clickbait lie", "Alt text", "Track CTR", "Save to memory/"]},
        "08_autonomous_schedules.json": {"count": 8, "templates": ["daily_ai_reel", "daily_scam_alert", "github_trending_daily", "finance_mwf", "weekend_deepdive", "isro_watch", "startup_case", "trend_radar"]},
        "09_quality_error_recovery.json": {"count": 10, "playbooks": ["LLM 3-retry 5-slot", "FFprobe sync", "0-corrupt-frame", "Audio>-60dB", "Black<80%", "Skill->Apple->FFmpeg", "ElevenLabs->EdgeTTS", "Live URL<400", "Checkpoint resume", "TG alerts"]},
        "10_recommended_github_skills.json": {"count": 12, "repos": ["remotion-dev/remotion", "ManimCommunity/manim", "motion-canvas/motion-canvas", "SYSTRAN/faster-whisper", "Zulko/moviepy", "yt-dlp/yt-dlp", "browser-use/browser-use", "anthropics/skills", "pydantic/pydantic-ai", "mickael-kerjean/filestash", "upscayl/upscayl-ncnn", "ggerganov/whisper.cpp"]},
    }
    for fn, ct in arsenal.items():
        fp = VAULT_ROOT / "arsenal" / fn
        if not fp.exists(): fp.write_text(json.dumps(ct, indent=2, ensure_ascii=False), encoding="utf-8")
    for rel, dft in [("skills/registry.json", {"skills": []}), ("goals/schedules.json", {"missions": []})]:
        p = VAULT_ROOT / rel
        if not p.exists(): p.write_text(json.dumps(dft, indent=2), encoding="utf-8")
    return VAULT_ROOT

def post_agent_message(job_id: str, sender: str, receiver: str, message: str) -> None:
    init_agent_vault()
    with (VAULT_ROOT / "comms" / f"bus_{job_id}.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": datetime.now(timezone.utc).isoformat(), "from": sender, "to": receiver, "msg": message}, ensure_ascii=False) + "\n")
""",

    "core/memory.py": r"""from datetime import datetime, timezone
from pathlib import Path
from typing import List
from pydantic import BaseModel
from core.llm import generate_structured

class MemoryUpdate(BaseModel): filename: str; section_title: str; rule_or_note: str
class ReflectionOutput(BaseModel): what_went_well: str; mistakes_or_retries: str; updates: List[MemoryUpdate]

class AgentMemory:
    def __init__(self, root: Path = Path("agent_vault/memory")):
        self.root = root.resolve()
        for sub in ["agents", "playbooks", "topics", "reflections"]: (self.root / sub).mkdir(parents=True, exist_ok=True)
        self.global_file, self.si_log = self.root / "MEMORY.md", self.root / "self_improvement.md"
        if not self.global_file.exists(): self.global_file.write_text("# Global Agent Memory\n\n- Natural Hindi/Hinglish.\n- Only verified facts.\n", encoding="utf-8")
        if not self.si_log.exists(): self.si_log.write_text("# Self-Improvement Log\n\n", encoding="utf-8")
    def _safe(self, rel: str) -> Path:
        c = rel.strip().lstrip("/\\"); c = c if c.endswith(".md") else f"{c}.md"; t = (self.root / c).resolve()
        if not str(t).startswith(str(self.root)): raise PermissionError("Blocked")
        t.parent.mkdir(parents=True, exist_ok=True); return t
    def list_md_files(self) -> List[str]: return sorted(str(p.relative_to(self.root)).replace("\\", "/") for p in self.root.rglob("*.md"))
    def read_md(self, rel: str) -> str: p = self._safe(rel); return p.read_text(encoding="utf-8") if p.exists() else ""
    def append_note(self, rel: str, title: str, body: str) -> str:
        p = self._safe(rel); ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        cur = p.read_text(encoding="utf-8") if p.exists() else f"# {p.stem}\n\n"
        p.write_text(cur + f"\n## {title} ({ts})\n{body.strip()}\n", encoding="utf-8"); return str(p.relative_to(self.root))
    def load_context_for(self, agent_id: str, max_chars: int = 3000) -> str:
        return (self.global_file.read_text(encoding="utf-8") + "\n\n" + self.read_md(f"agents/{agent_id}.md"))[-max_chars:]
    def reflect_and_improve(self, job_id: str, audit_events: list, user_feedback: str = "") -> ReflectionOutput:
        out = generate_structured(f"Job: {job_id}\nFeedback: {user_feedback}\nEvents: {audit_events[-20:]}\nFiles: {self.list_md_files()}\nExtract 1-3 rules.", ReflectionOutput, "Self-Improvement.", 0.3)
        self.append_note("self_improvement.md", f"Reflection {job_id}", f"- Worked: {out.what_went_well}\n- Issues: {out.mistakes_or_retries}")
        for u in out.updates: self.append_note(u.filename, u.section_title, u.rule_or_note)
        return out
""",

    "tools/free_browser.py": r"""import urllib.parse, xml.etree.ElementTree as ET
from typing import Dict, List
import httpx
from ddgs import DDGS

def get_google_trends_india(limit: int = 12) -> List[Dict[str, str]]:
    try:
        r = httpx.get("https://trends.google.com/trending/rss?geo=IN", timeout=15); r.raise_for_status()
        return [{"title": (i.findtext("title") or "").strip(), "link": (i.findtext("link") or "").strip()} for i in ET.fromstring(r.text).findall(".//item")[:limit]]
    except Exception: return []

def free_web_search(query: str, max_results: int = 6) -> List[Dict[str, str]]:
    try:
        with DDGS() as d: return [{"title": r.get("title", ""), "url": r.get("href", ""), "snippet": r.get("body", "")} for r in d.text(query, region="in-en", max_results=max_results)]
    except Exception:
        try:
            r = httpx.get(f"https://news.google.com/rss/search?q={urllib.parse.quote(query)}&hl=en-IN&gl=IN&ceid=IN:en", timeout=15)
            return [{"title": (i.findtext("title") or ""), "url": (i.findtext("link") or ""), "snippet": (i.findtext("pubDate") or "")} for i in ET.fromstring(r.text).findall(".//item")[:max_results]]
        except Exception: return []

def fetch_page_text(url: str, max_chars: int = 5000) -> str:
    try:
        r = httpx.get(f"https://r.jina.ai/{urllib.parse.quote(url, safe=':/?&=#')}", timeout=20, follow_redirects=True)
        if r.status_code == 200 and len(r.text.strip()) > 250: return r.text[:max_chars]
    except Exception: pass
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch(headless=True); pg = b.new_page(); pg.goto(url, timeout=25000, wait_until="domcontentloaded"); txt = pg.inner_text("body"); b.close(); return txt[:max_chars]
    except Exception as e: return f"[Fetch failed: {e}]"
""",

    "skills/skill_manager.py": r"""import json, subprocess
from typing import Dict, List
from pydantic import BaseModel
from core.llm import generate_structured
from core.vault import VAULT_ROOT, init_agent_vault

class GeneratedSkillAdapter(BaseModel): skill_name: str; category: str; summary: str; adapter_python_code: str

def list_installed_skills() -> List[Dict]:
    init_agent_vault()
    return json.loads((VAULT_ROOT / "skills" / "registry.json").read_text(encoding="utf-8")).get("skills", [])

def install_github_skill(repo_url_or_slug: str, purpose: str = "video editing & motion graphics") -> Dict:
    init_agent_vault()
    slug = repo_url_or_slug.strip().replace("https://github.com/", "").rstrip("/")
    repo_url = f"https://github.com/{slug}.git" if not repo_url_or_slug.startswith("http") else repo_url_or_slug
    dest = VAULT_ROOT / "repos" / slug.split("/")[-1].replace(".git", "")
    if not dest.exists(): subprocess.run(["git", "clone", "--depth", "1", repo_url, str(dest)], check=True, capture_output=True, text=True)
    docs = "".join((dest / c).read_text(encoding="utf-8", errors="ignore")[:4000] for c in ["SKILL.md", "README.md", "readme.md"] if (dest / c).exists())
    if (dest / "requirements.txt").exists(): subprocess.run(["pip", "install", "-q", "-r", str(dest / "requirements.txt")], capture_output=True)
    spec = generate_structured(f"Repo: {repo_url}\nPath: {dest}\nPurpose: {purpose}\nDocs:\n{docs}\nDefine `def run_skill(input_json: dict, output_path: str) -> str:`.", GeneratedSkillAdapter, "Skill Installer.", 0.2)
    sdir = VAULT_ROOT / "skills" / "custom" / spec.skill_name; sdir.mkdir(parents=True, exist_ok=True)
    (sdir / "SKILL.md").write_text(f"# {spec.skill_name}\n- Repo: {repo_url}\n- {spec.summary}\n", encoding="utf-8")
    (sdir / "adapter.py").write_text(spec.adapter_python_code, encoding="utf-8")
    rp = VAULT_ROOT / "skills" / "registry.json"; reg = json.loads(rp.read_text(encoding="utf-8"))
    reg["skills"] = [s for s in reg["skills"] if s["name"] != spec.skill_name]
    reg["skills"].append({"name": spec.skill_name, "category": spec.category, "repo": repo_url, "adapter_path": str(sdir / "adapter.py"), "enabled": True})
    rp.write_text(json.dumps(reg, indent=2), encoding="utf-8"); return reg["skills"][-1]
""",

    "engines/apple_motion.py": r"""import importlib.util, json, subprocess
from pathlib import Path
from typing import Dict, List
from playwright.sync_api import sync_playwright
from skills.skill_manager import list_installed_skills

APPLE_HTML = '''<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1920px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",sans-serif;background:#050816;color:#f8fafc;position:relative}
.aurora{position:absolute;inset:-25%;background:radial-gradient(circle at 25% 25%,rgba(56,189,248,.35),transparent 45%),radial-gradient(circle at 80% 70%,rgba(168,85,247,.30),transparent 50%);filter:blur(60px)}
.bg-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.34}
.bar-bg{position:absolute;top:62px;left:72px;right:72px;height:8px;background:rgba(255,255,255,.15);border-radius:99px}
.bar-fill{height:100%;background:linear-gradient(90deg,#38bdf8,#a855f7);border-radius:99px;width:0%}
.island{position:absolute;top:110px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,.78);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:18px 42px;font-size:32px;font-weight:600}
.bento{position:absolute;left:72px;right:72px;bottom:320px;background:rgba(255,255,255,.08);backdrop-filter:blur(32px);border:1px solid rgba(255,255,255,.18);border-radius:44px;padding:58px 54px}
.headline{font-size:66px;font-weight:800;line-height:1.18;background:linear-gradient(135deg,#fff 30%,#93c5fd 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.sub{margin-top:24px;font-size:36px;line-height:1.38;color:#cbd5e1;font-weight:500}
</style></head><body>
<div class="aurora" id="aurora"></div><img class="bg-img" id="bg" src="">
<div class="bar-bg"><div class="bar-fill" id="bar"></div></div>
<div class="island" id="island">LIVE</div>
<div class="bento" id="bento"><div class="headline" id="headline"></div><div class="sub" id="sub"></div></div>
<script>
const SCENES=__SCENES__;const TOTAL=__TOTAL__;
function spring(p){return p<=0?0:p>=1?1:1-Math.exp(-7*p)*Math.cos(10*p);}
window.renderAtTime=function(t){
  document.getElementById("bar").style.width=Math.min(100,(t/TOTAL)*100)+"%";
  let acc=0,cur=SCENES[SCENES.length-1],lt=0;
  for(const s of SCENES){if(t>=acc&&t<acc+s.dur){cur=s;lt=t-acc;break;}acc+=s.dur;}
  const sp=spring(Math.min(1,lt/0.55));
  if(cur.img_uri)document.getElementById("bg").src=cur.img_uri;
  document.getElementById("bg").style.transform=`scale(${1.0+0.08*(lt/cur.dur)})`;
  document.getElementById("aurora").style.transform=`translate(${Math.sin(t*.7)*40}px,${Math.cos(t*.5)*40}px)`;
  document.getElementById("island").innerText=cur.badge;
  document.getElementById("island").style.transform=`translateX(-50%) scale(${0.85+0.15*sp})`;
  document.getElementById("bento").style.transform=`translateY(${(1-sp)*80}px) scale(${0.94+0.06*sp})`;
  document.getElementById("bento").style.opacity=Math.min(1,lt/0.25);
  document.getElementById("headline").innerText=cur.title;
  document.getElementById("sub").innerText=cur.caption;
};
</script></body></html>'''

def render_apple_motion_video(scenes: List[Dict], audio_path: Path, output_mp4: Path, total_duration: float, fps: int = 30) -> Dict:
    for sk in [s for s in list_installed_skills() if s.get("enabled") and s.get("category") in ("video_editing", "motion_graphics")]:
        try:
            sp = importlib.util.spec_from_file_location("custom_skill", sk["adapter_path"]); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
            mod.run_skill({"scenes": scenes, "audio": str(audio_path), "duration": total_duration}, str(output_mp4))
            if output_mp4.exists() and output_mp4.stat().st_size > 200_000: return {"renderer": f"Installed Skill ({sk['name']})", "fps": fps}
        except Exception: pass
    per_dur = max(2.5, total_duration / max(1, len(scenes)))
    payload = [{"img_uri": Path(sc["file"]).resolve().as_uri() if Path(sc["file"]).exists() else "", "badge": sc.get("badge", f"POINT {i+1}"), "title": sc.get("on_screen_text", "")[:55], "caption": sc.get("narration", "")[:110], "dur": per_dur} for i, sc in enumerate(scenes)]
    html_path = output_mp4.parent / "apple_stage.html"
    html_path.write_text(APPLE_HTML.replace("__SCENES__", json.dumps(payload)).replace("__TOTAL__", f"{total_duration:.2f}"), encoding="utf-8")
    proc = subprocess.Popen(["ffmpeg", "-y", "-f", "image2pipe", "-vcodec", "png", "-r", str(fps), "-i", "-", "-i", str(audio_path), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(output_mp4)], stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    frames = max(fps, int(total_duration * fps))
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True); pg = b.new_page(viewport={"width": 1080, "height": 1920}); pg.goto(html_path.resolve().as_uri(), wait_until="load")
        for f in range(frames): pg.evaluate(f"window.renderAtTime({f / fps:.4f})"); proc.stdin.write(pg.screenshot(type="png"))
        b.close()
    proc.stdin.close(); err = proc.stderr.read().decode("utf-8", errors="ignore")
    if proc.wait() != 0: raise RuntimeError(f"FFmpeg failed: {err[-300:]}")
    return {"renderer": "Apple-Style Spring Glassmorphism Engine", "fps": fps, "frames": frames}
""",

    "agents/research_agents.py": r"""from typing import List
from pydantic import BaseModel
from core.llm import generate_structured
from core.workspace import SharedWorkspace
from tools.free_browser import fetch_page_text, free_web_search, get_google_trends_india

class TopicIdea(BaseModel): title: str; angle: str; viral_score: int; target_audience: str
class TrendOutput(BaseModel): selected_topic: str; ideas: List[TopicIdea]; content_calendar_note: str
class ResearchClaim(BaseModel): claim_id: str; fact: str; source_url: str; category: str
class DeepResearchOutput(BaseModel): topic: str; summary: str; claims: List[ResearchClaim]
class VerifiedClaim(BaseModel): claim_id: str; fact: str; status: str; reason: str; source_url: str
class FactCheckOutput(BaseModel): pass_rate_percent: int; verified_claims: List[VerifiedClaim]

def agent_02_trend_research(ws: SharedWorkspace, user_prompt: str, memory_ctx: str = "") -> dict:
    out = generate_structured(f"Memory:\n{memory_ctx}\nRequest: {user_prompt}\nTrends: {get_google_trends_india(10)}\nWeb: {free_web_search(user_prompt + ' trending india', 5)}\nPick strongest viral topic.", TrendOutput, "02. Trend Agent.", on_event=lambda m: ws.log("02_Trend", "LLM", m))
    d = out.model_dump(); ws.write_json(ws.path("01_trends/trends.json"), d); return d

def agent_03_deep_research(ws: SharedWorkspace, topic: str, memory_ctx: str = "") -> dict:
    hits = free_web_search(topic, 6); pages = [{"url": h["url"], "text": fetch_page_text(h["url"], 3000)} for h in hits[:3]]; ws.add_sources(hits)
    out = generate_structured(f"Memory:\n{memory_ctx}\nTopic: {topic}\nHits: {hits}\nPages: {pages}\nExtract 6-8 factual claims with exact source_url.", DeepResearchOutput, "03. Deep Research Agent.", on_event=lambda m: ws.log("03_Research", "LLM", m))
    d = out.model_dump(); ws.write_json(ws.path("02_research/research.json"), d); return d

def agent_04_fact_checker(ws: SharedWorkspace, memory_ctx: str = "") -> dict:
    res = ws.read_json(ws.path("02_research/research.json"))
    cross = [{"claim_id": c["claim_id"], "hits": free_web_search(c["fact"], 3)} for c in res.get("claims", [])[:5]]
    out = generate_structured(f"Memory:\n{memory_ctx}\nClaims: {res}\nCross-check: {cross}\nMark VERIFIED or REJECTED.", FactCheckOutput, "04. Fact-Checker Agent.", 0.1, on_event=lambda m: ws.log("04_FactCheck", "LLM", m))
    d = out.model_dump(); ws.write_json(ws.path("03_factcheck/verified_facts.json"), d); return d
""",

    "agents/creative_agents.py": r"""from typing import List
import httpx
from PIL import Image, ImageDraw
from pydantic import BaseModel
from core.llm import generate_structured
from core.workspace import SharedWorkspace

class ScriptSegment(BaseModel): scene_no: int; narration_hindi: str; emotion: str; claim_ids_used: List[str]
class ScriptOutput(BaseModel): title_working: str; hook_0_3s: str; segments: List[ScriptSegment]; cta_outro: str
class StoryScene(BaseModel): scene_no: int; visual_keyword: str; on_screen_text: str; sfx_cue: str
class StoryboardOutput(BaseModel): aspect_ratio: str; scenes: List[StoryScene]

def agent_05_scriptwriter(ws: SharedWorkspace, user_prompt: str, feedback: str = "", memory_ctx: str = "") -> dict:
    facts = ws.read_json(ws.path("03_factcheck/verified_facts.json"))
    verified = [c for c in facts.get("verified_claims", []) if c["status"] == "VERIFIED"] or facts.get("verified_claims", [])
    out = generate_structured(f"Memory:\n{memory_ctx}\nTopic: {user_prompt}\nFeedback: {feedback}\nFacts: {verified}\nWrite 45-60s Hindi script in 5-6 scenes.", ScriptOutput, "05. Scriptwriter.", on_event=lambda m: ws.log("05_Script", "LLM", m))
    d = out.model_dump(); ws.write_json(ws.path("04_script/script.json"), d); return d

def agent_06_storyboarder(ws: SharedWorkspace, memory_ctx: str = "") -> dict:
    out = generate_structured(f"Memory:\n{memory_ctx}\nStoryboard scenes for:\n{ws.read_json(ws.path('04_script/script.json'))}", StoryboardOutput, "06. Storyboarder.", on_event=lambda m: ws.log("06_Storyboard", "LLM", m))
    d = out.model_dump(); ws.write_json(ws.path("05_storyboard/storyboard.json"), d); return d

def agent_07_asset_scout(ws: SharedWorkspace) -> dict:
    sb = ws.read_json(ws.path("05_storyboard/storyboard.json")); licenses = []
    for sc in sb["scenes"]:
        sdir = ws.path(f"06_assets/scene_{sc['scene_no']:02d}"); sdir.mkdir(parents=True, exist_ok=True); img_p = sdir / "visual.jpg"; ok = False
        try:
            r = httpx.get("https://commons.wikimedia.org/w/api.php", params={"action": "query", "generator": "search", "gsrsearch": f"{sc['visual_keyword']} filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 3, "prop": "imageinfo", "iiprop": "url", "iiurlwidth": 1080, "format": "json"}, headers={"User-Agent": "AutopilotStudio/1.0"}, timeout=15)
            for p in r.json().get("query", {}).get("pages", {}).values():
                u = p.get("imageinfo", [{}])[0].get("thumburl") or p.get("imageinfo", [{}])[0].get("url")
                if u and u.lower().endswith((".jpg", ".jpeg", ".png")): img_p.write_bytes(httpx.get(u, timeout=20, follow_redirects=True).content); ok = True; break
        except Exception: pass
        if not ok: img = Image.new("RGB", (1080, 1920), (15, 23, 42)); ImageDraw.Draw(img).text((80, 900), sc["on_screen_text"][:40], fill=(248, 250, 252)); img.save(img_p)
        licenses.append({"scene_no": sc["scene_no"], "file": str(img_p), "source": "Wikimedia" if ok else "Backdrop"})
    ws.write_json(ws.path("06_assets/licenses.json"), {"assets": licenses}); return {"assets": licenses}
""",

    "agents/production_agents.py": r"""import asyncio, base64, json, subprocess
from pathlib import Path
from typing import List
import httpx
from PIL import Image, ImageDraw
from pydantic import BaseModel
from core.llm import generate_structured
from core.mcp_client import call_mcp_tool_by_keyword
from core.verifiers import verify_live_url, verify_render
from core.workspace import SharedWorkspace
from engines.apple_motion import render_apple_motion_video

class SEOPack(BaseModel): title: str; description: str; hashtags: List[str]; thumbnail_headline: str

def _refresh_el(cfg: dict, cfg_path: Path) -> str:
    tok, ref = cfg.get("access_token", ""), cfg.get("refresh_token", "")
    if ref and cfg.get("token_endpoint") and cfg.get("client_id"):
        try:
            r = httpx.post(cfg["token_endpoint"], data={"grant_type": "refresh_token", "refresh_token": ref, "client_id": cfg["client_id"]}, timeout=15)
            if r.status_code == 200 and r.json().get("access_token"):
                cfg["access_token"] = r.json()["access_token"]; cfg_path.write_text(json.dumps(cfg, indent=2), encoding="utf-8"); return cfg["access_token"]
        except Exception: pass
    return tok

async def _el_mcp_tts(text: str, out_mp3: Path) -> bool:
    cp = Path("config/elevenlabs_plugin.json")
    if not cp.exists(): return False
    tok = _refresh_el(json.loads(cp.read_text(encoding="utf-8")), cp)
    if not tok: return False
    from mcp import ClientSession
    try: from mcp.client.streamable_http import streamablehttp_client
    except ImportError: from mcp.client.streamable_http import streamable_http_client as streamablehttp_client
    async with streamablehttp_client("https://api.elevenlabs.io/v1/mcp", headers={"Authorization": f"Bearer {tok}"}) as (r, w, _):
        async with ClientSession(r, w) as s:
            await s.initialize()
            tts = next((t.name for t in (await s.list_tools()).tools if "text_to_speech" in t.name), None)
            if not tts: return False
            res = await s.call_tool(tts, arguments={"text": text, "model_id": "eleven_multilingual_v2"})
            for it in res.content:
                if hasattr(it, "data") and it.data: out_mp3.write_bytes(base64.b64decode(it.data)); return True
                blob = getattr(getattr(it, "resource", None), "blob", None)
                if blob: out_mp3.write_bytes(base64.b64decode(blob)); return True
                txt = getattr(it, "text", "")
                if txt.startswith("http"): out_mp3.write_bytes(httpx.get(txt.strip(), timeout=60, follow_redirects=True).content); return True
    return False

def agent_08_voice_production(ws: SharedWorkspace) -> dict:
    sc = ws.read_json(ws.path("04_script/script.json"))
    txt = " ".join([sc["hook_0_3s"]] + [s["narration_hindi"] for s in sc["segments"]] + [sc["cta_outro"]])
    ap = ws.path("07_audio/narration.mp3"); eng = "ElevenLabs OAuth MCP"
    try: ok = asyncio.run(_el_mcp_tts(txt, ap))
    except Exception: ok = False
    if not ok or not ap.exists() or ap.stat().st_size < 5000:
        import edge_tts; asyncio.run(edge_tts.Communicate(txt, voice="hi-IN-MadhurNeural", rate="+4%").save(str(ap))); eng = "Edge-TTS Hindi"
    dur = float(json.loads(subprocess.run(["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", str(ap)], capture_output=True, text=True).stdout)["format"]["duration"])
    out = {"audio_path": str(ap), "duration_sec": dur, "engine": eng}; ws.write_json(ws.path("07_audio/voice_meta.json"), out); return out

def agent_09_video_production(ws: SharedWorkspace) -> dict:
    assets, sb, segs, v = ws.read_json(ws.path("06_assets/licenses.json"))["assets"], ws.read_json(ws.path("05_storyboard/storyboard.json"))["scenes"], ws.read_json(ws.path("04_script/script.json"))["segments"], ws.read_json(ws.path("07_audio/voice_meta.json"))
    scenes = [{"file": a["file"], "on_screen_text": sb[i]["on_screen_text"] if i < len(sb) else "", "narration": segs[i]["narration_hindi"] if i < len(segs) else "", "badge": f"POINT {i+1}"} for i, a in enumerate(assets)]
    mp4 = ws.path("08_video/final_video.mp4"); rm = render_apple_motion_video(scenes, Path(v["audio_path"]), mp4, v["duration_sec"])
    ok, msg, rep = verify_render(mp4, v["duration_sec"])
    if not ok: raise RuntimeError(f"4-Layer Check Failed: {msg}")
    out = {"video_path": str(mp4), "render_meta": rm, "verification": rep}; ws.write_json(ws.path("08_video/render_report.json"), out); return out

def agent_10_seo_and_publish(ws: SharedWorkspace, auto_publish: bool = False) -> dict:
    sc, vm = ws.read_json(ws.path("04_script/script.json")), ws.read_json(ws.path("08_video/render_report.json"))