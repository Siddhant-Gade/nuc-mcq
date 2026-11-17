import '../../../core/localization/app_localizations.dart';
import '../../bookmarks/cubit/bookmarks_cubit.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/theme_cubit.dart';
import '../../../core/widgets/frosted_card.dart';
import '../../../core/widgets/royal_button.dart';
import '../../auth/cubit/auth_cubit.dart';
import '../../auth/models/student_identity.dart';
import '../../question_bank/repository/question_bank_repository.dart';
import '../../results/cubit/results_cubit.dart';
import '../../sync/cubit/sync_cubit.dart';
import '../../test_engine/services/test_generator.dart';
import '../../../core/services/push_notification_service.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({
    super.key,
    required this.identity,
  });

  final StudentIdentity identity;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final themeMode = context.watch<ThemeCubit>().state;

    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('profile_title')),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Student Profile Header Card (Google Account style)
            FrostedCard(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: isDark
                        ? AppColors.darkBlueSurface
                        : AppColors.googleBlueSurface,
                    child: Text(
                      (identity.name?.isNotEmpty == true)
                          ? identity.name![0].toUpperCase()
                          : ((identity.email?.isNotEmpty == true)
                              ? identity.email![0].toUpperCase()
                              : 'S'),
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w600,
                        color: isDark ? AppColors.darkBluePrimary : AppColors.googleBlue,
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          identity.name ?? (identity.email ?? context.tr('profile_student')),
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                            color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          identity.studentId != null
                              ? context.tr('profile_prn_enrolled', {'prn': identity.studentId.toString()})
                              : context.tr('profile_enrolled_student'),
                          style: TextStyle(
                            fontSize: 12,
                            color: isDark ? AppColors.darkTextSecondary : AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF13381B) : AppColors.googleGreenSurface,
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: AppColors.googleGreen.withOpacity(0.3)),
                    ),
                    child: Text(
                      context.tr('profile_active'),
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: AppColors.googleGreen,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // My Batch section — only show if batchId is known
            if (identity.batchId != null) ...[
              Text(
                context.tr('my_batch_title'),
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              FrostedCard(
                padding: const EdgeInsets.all(14),
                child: Column(
                  children: [
                    _SpecRow(label: context.tr('batch_id_label'), value: identity.batchId!),
                    if (identity.batchName != null)
                      _SpecRow(label: context.tr('batch_name_label'), value: identity.batchName!),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ],

            // Theme Settings
            Text(
              context.tr('appearance_title'),
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            FrostedCard(
              padding: const EdgeInsets.all(12),
              child: Column(
                children: [
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                    title: Text(context.tr('theme_light')),
                    subtitle: Text(context.tr('profile_light_desc')),
                    leading: Radio<ThemeMode>(
                      value: ThemeMode.light,
                      groupValue: themeMode,
                      activeColor: isDark ? AppColors.darkBluePrimary : AppColors.googleBlue,
                      onChanged: (mode) {
                        if (mode != null) context.read<ThemeCubit>().setLightMode();
                      },
                    ),
                    onTap: () => context.read<ThemeCubit>().setLightMode(),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                    title: Text(context.tr('theme_dark')),
                    subtitle: Text(context.tr('profile_dark_desc')),
                    leading: Radio<ThemeMode>(
                      value: ThemeMode.dark,
                      groupValue: themeMode,
                      activeColor: isDark ? AppColors.darkBluePrimary : AppColors.googleBlue,
                      onChanged: (mode) {
                        if (mode != null) context.read<ThemeCubit>().setDarkMode();
                      },
                    ),
                    onTap: () => context.read<ThemeCubit>().setDarkMode(),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Data & Cloud Sync
            Text(
              context.tr('profile_data_sync'),
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            FrostedCard(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  BlocBuilder<ResultsCubit, ResultsState>(
                    builder: (context, state) {
                      final stats = state is ResultsLoaded ? state.stats : null;
                      return Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(context.tr('profile_pending_sync')),
                          Text(
                            context.tr('profile_records', {'count': (stats?.pendingSyncCount ?? 0).toString()}),
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                        ],
                      );
                    },
                  ),
                  const SizedBox(height: 10),
                  BlocConsumer<SyncCubit, SyncState>(
                    listener: (context, syncState) {
                      if (syncState is SyncCompleted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              context.tr('profile_sync_complete', {'synced': syncState.summary.syncedCount.toString(), 'failed': syncState.summary.failedCount.toString()}),
                            ),
                            backgroundColor: syncState.summary.hasErrors
                                ? AppColors.googleYellow
                                : AppColors.googleGreen,
                          ),
                        );
                        context.read<ResultsCubit>().loadResults();
                      }
                    },
                    builder: (context, syncState) {
                      final isSyncing = syncState is SyncInProgress;
                      return RoyalButton(
                        text: context.tr('profile_sync_now'),
                        icon: Icons.cloud_sync_outlined,
                        isLoading: isSyncing,
                        onPressed: () => context.read<SyncCubit>().syncNow(),
                      );
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Push Notifications & Background Alerts
            Text(
              context.tr('profile_notif_title'),
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            FrostedCard(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.notifications_active_outlined,
                        size: 20,
                        color: isDark ? AppColors.darkBluePrimary : AppColors.googleBlue,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        context.tr('profile_bg_delivery'),
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    context.tr('profile_miui_desc'),
                    style: TextStyle(
                      fontSize: 12,
                      color: isDark ? AppColors.darkTextSecondary : AppColors.textSecondary,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    context.tr('profile_miui_steps'),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          icon: const Icon(Icons.bolt_rounded, size: 16),
                          label: Text(context.tr('profile_autostart'), style: const TextStyle(fontSize: 12)),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 10),
                            side: BorderSide(
                              color: isDark ? AppColors.darkBluePrimary : AppColors.googleBlue,
                            ),
                          ),
                          onPressed: () => PushNotificationService.instance.openAutoStartSettings(),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton.icon(
                          icon: const Icon(Icons.settings_outlined, size: 16),
                          label: Text(context.tr('profile_app_alerts'), style: const TextStyle(fontSize: 12)),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 10),
                            side: BorderSide(
                              color: isDark ? AppColors.darkBluePrimary : AppColors.googleBlue,
                            ),
                          ),
                          onPressed: () => PushNotificationService.instance.openNotificationSettings(),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            // Institute Info
            Text(
              context.tr('profile_about'),
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: isDark ? AppColors.darkTextPrimary : AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            FrostedCard(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  _SpecRow(label: context.tr('about_institute'), value: context.tr('institute_name')),
                  _SpecRow(label: context.tr('about_curriculum'), value: context.tr('about_mscit_auth')),
                  _SpecRow(label: context.tr('about_app_version'), value: '1.0.1'),
                  _SpecRow(label: context.tr('about_question_bank'), value: context.tr('about_offline', {'v': QuestionBankRepository.version.toString()})),
                  _SpecRow(label: context.tr('about_exam_blueprint'), value: context.tr('about_blueprint_q', {'v': TestGenerator.currentBlueprintVersion.toString()})),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Sign Out
            RoyalButton(
              text: context.tr('btn_sign_out'),
              icon: Icons.logout_rounded,
              isSecondary: true,
              onPressed: () {
                context.read<BookmarksCubit>().clearAll(); // per-device storage
                context.read<AuthCubit>().signOut();
              },
            ),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }
}

class _SpecRow extends StatelessWidget {
  const _SpecRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              color: isDark ? AppColors.darkTextSecondary : AppColors.textSecondary,
            ),
          ),
          Text(
            value,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}
