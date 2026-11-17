import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../localization/app_localizations.dart';

/// Compares semver-ish strings (x.y.z, `+build` ignored, missing parts = 0).
int compareVersions(String a, String b) {
  List<int> parse(String v) => v
      .split('+')
      .first
      .split('.')
      .map((p) => int.tryParse(p.trim()) ?? 0)
      .toList();
  final x = parse(a), y = parse(b);
  final n = x.length > y.length ? x.length : y.length;
  for (var i = 0; i < n; i++) {
    final c = (i < x.length ? x[i] : 0).compareTo(i < y.length ? y[i] : 0);
    if (c != 0) return c;
  }
  return 0;
}

class UpdateInfo {
  const UpdateInfo({required this.message, required this.apkUrl});
  final String message;
  final String apkUrl;
}

/// Non-null while a mandatory update blocks the app.
final ValueNotifier<UpdateInfo?> requiredUpdate = ValueNotifier<UpdateInfo?>(null);

/// Full-screen blocker stacked above the whole app by MaterialApp.builder.
class RequiredUpdateScreen extends StatelessWidget {
  const RequiredUpdateScreen({super.key, required this.info});
  final UpdateInfo info;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.system_update_rounded, size: 72),
              const SizedBox(height: 20),
              Text(
                l.text('updateRequiredTitle'),
                style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              Text(info.message, textAlign: TextAlign.center),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () => launchUrl(
                  Uri.parse(info.apkUrl),
                  mode: LaunchMode.externalApplication,
                ),
                child: Text(l.text('updateNow')),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Checks the backend for a newer APK; silent on any error. Android only.
Future<void> checkForUpdate(BuildContext context, Dio dio) async {
  if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
  try {
    final res = await dio.get<Object?>('/api/v1/app/version');
    final raw = res.data;
    // Accept either a bare object or the `{ success, data }` envelope.
    final data = (raw is Map && raw['data'] is Map ? raw['data'] : raw) as Map;
    final apkUrl = data['apkUrl'] as String?;
    if (apkUrl == null || apkUrl.isEmpty) return;
    final latest = data['latest'] as String?;
    final min = data['min'] as String?;
    final notes = data['notes'] as String?;
    final installed = (await PackageInfo.fromPlatform()).version;

    final required = min != null && compareVersions(installed, min) < 0;
    if (!required) {
      if (latest == null || compareVersions(installed, latest) >= 0) return;
      final prefs = await SharedPreferences.getInstance();
      if (prefs.getBool('update_dismissed_$latest') ?? false) return;
    }
    if (!context.mounted) return;

    final l = AppLocalizations.of(context);
    void download() =>
        launchUrl(Uri.parse(apkUrl), mode: LaunchMode.externalApplication);
    final message = [
      l.text(required ? 'updateRequiredBody' : 'updateAvailableBody'),
      if (notes != null && notes.isNotEmpty) notes,
    ].join('\n\n');

    if (required) {
      // Shown by MaterialApp.builder above the Navigator so no route
      // manipulation (popUntil on auth change) can remove it.
      requiredUpdate.value = UpdateInfo(message: message, apkUrl: apkUrl);
      return;
    }

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(l.text('updateAvailableTitle')),
        content: Text(message),
        actions: [
          TextButton(
            onPressed: () async {
              final prefs = await SharedPreferences.getInstance();
              await prefs.setBool('update_dismissed_$latest', true);
              if (ctx.mounted) Navigator.of(ctx).pop();
            },
            child: Text(l.text('later')),
          ),
          FilledButton(
            onPressed: () {
              download();
              Navigator.of(ctx).pop();
            },
            child: Text(l.text('updateNow')),
          ),
        ],
      ),
    );
  } catch (e) {
    debugPrint('[UpdateChecker] $e');
  }
}
