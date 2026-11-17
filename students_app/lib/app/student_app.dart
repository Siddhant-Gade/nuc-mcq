import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import '../core/localization/app_localizations.dart';
import '../core/localization/locale_cubit.dart';
import '../core/update/update_checker.dart';
import '../core/theme/app_theme.dart';
import '../core/theme/theme_cubit.dart';
import '../features/auth/cubit/auth_cubit.dart';
import '../features/auth/screens/login_screen.dart';
import '../features/auth/screens/unauthorized_screen.dart';
import '../features/auth/models/student_identity.dart';
import '../features/bookmarks/cubit/bookmarks_cubit.dart';
import '../features/bookmarks/repository/bookmarks_repository.dart';
import '../features/broadcasts/cubit/broadcast_cubit.dart';
import '../features/broadcasts/repository/broadcast_repository.dart';
import '../features/home/home_shell.dart';
import '../features/question_bank/repository/question_bank_repository.dart';
import '../features/results/cubit/results_cubit.dart';
import '../features/results/repository/results_repository.dart';
import '../core/services/push_notification_service.dart';
import '../features/study_materials/repository/study_materials_repository.dart';
import '../features/study_materials/screens/study_materials_screen.dart';
import '../features/sync/cubit/sync_cubit.dart';
import '../features/sync/repository/sync_repository.dart';
import '../features/test_engine/services/test_generator.dart';

import '../features/broadcasts/screens/broadcasts_screen.dart';

final GlobalKey<NavigatorState> rootNavigatorKey = GlobalKey<NavigatorState>();

/// Root Application widget providing theming, localization and routing.
class StudentApp extends StatefulWidget {
  const StudentApp({
    super.key,
    required this.authCubit,
    required this.broadcastRepository,
    required this.questionBankRepository,
    required this.testGenerator,
    required this.resultsRepository,
    required this.studyMaterialsRepository,
    required this.syncRepository,
    required this.bookmarksRepository,
  });

  final AuthCubit authCubit;
  final BroadcastRepository broadcastRepository;
  final QuestionBankRepository questionBankRepository;
  final TestGenerator testGenerator;
  final ResultsRepository resultsRepository;
  final StudyMaterialsRepository studyMaterialsRepository;
  final SyncRepository syncRepository;
  final BookmarksRepository bookmarksRepository;

  @override
  State<StudentApp> createState() => _StudentAppState();
}

class _StudentAppState extends State<StudentApp> with WidgetsBindingObserver {
  Map<String, dynamic>? _pendingNotificationPayload;
  late final SyncCubit _syncCubit = SyncCubit(widget.syncRepository);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _setupNotificationHandling();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _syncCubit.close();
    super.dispose();
  }

  void _setupNotificationHandling() {
    PushNotificationService.instance.onNotificationTap = (data) {
      _handleNotificationPayload(data);
    };
    PushNotificationService.instance.onNotificationReceived = (data) {
      if (data['type']?.toString().toUpperCase() == 'ACCOUNT_REVOKED') {
        widget.authCubit.refreshStatus();
        rootNavigatorKey.currentState?.popUntil((route) => route.isFirst);
      }
    };

    // Request runtime notification permission on UI mount (ensures Android 13+ dialog displays)
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await PushNotificationService.instance.requestNotificationPermissions();
      final initialPayload = await PushNotificationService.instance
          .getInitialPayload();
      if (initialPayload != null && initialPayload.isNotEmpty) {
        _handleNotificationPayload(initialPayload);
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      widget.authCubit.refreshStatus(silent: true);
      // No connectivity plugin: retry pending result uploads when app resumes.
      if (widget.authCubit.state is AuthAuthenticated) _syncCubit.syncNow();
    }
  }

  void _onAuthenticated() {
    if (_pendingNotificationPayload != null) {
      final payload = _pendingNotificationPayload!;
      _pendingNotificationPayload = null;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _handleNotificationPayload(payload);
      });
    }
  }

  Future<void> _handleNotificationPayload(Map<String, dynamic> data) async {
    final type = data['type']?.toString().toUpperCase();
    final actionRoute = data['actionRoute']?.toString();
    final destination = data['destination']?.toString();
    final broadcastId = data['broadcastId']?.toString();
    final materialId = data['materialId']?.toString();

    debugPrint(
      '[StudentApp] Handling notification payload: type=$type, actionRoute=$actionRoute, broadcastId=$broadcastId, materialId=$materialId',
    );

    if (broadcastId != null && broadcastId.isNotEmpty) {
      PushNotificationService.instance.dismissNotification(broadcastId);
    }

    if (type == 'AUTHORIZATION' || actionRoute == '/login') {
      widget.authCubit.refreshStatus();
      return;
    }

    final isAuthenticated = widget.authCubit.state is AuthAuthenticated;
    if (!isAuthenticated) {
      _pendingNotificationPayload = data;
      return;
    }

    final navContext = rootNavigatorKey.currentContext;
    if (navContext == null || !navContext.mounted) {
      _pendingNotificationPayload = data;
      return;
    }

    if (type == 'BROADCAST' ||
        type == 'ANNOUNCEMENT' ||
        actionRoute == '/broadcasts' ||
        destination == 'broadcasts' ||
        (broadcastId != null && broadcastId.isNotEmpty)) {
      Navigator.of(
        navContext,
      ).push(MaterialPageRoute(builder: (_) => const BroadcastsScreen()));
    } else if ((type == 'STUDY_MATERIAL' ||
            actionRoute == '/notes' ||
            materialId != null) &&
        materialId != null &&
        materialId.isNotEmpty) {
      try {
        final materials = await widget.studyMaterialsRepository
            .getAllMaterials();
        final match = materials.where((m) => m.id == materialId).firstOrNull;
        if (match != null && navContext.mounted) {
          StudyMaterialsScreen.openReaderModal(
            navContext,
            match,
            widget.studyMaterialsRepository,
          );
        }
      } catch (e) {
        debugPrint('[StudentApp] Deep-link error opening material: $e');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider.value(value: widget.questionBankRepository),
        RepositoryProvider.value(value: widget.testGenerator),
        RepositoryProvider.value(value: widget.resultsRepository),
        RepositoryProvider.value(value: widget.studyMaterialsRepository),
        RepositoryProvider.value(value: widget.syncRepository),
        RepositoryProvider.value(value: widget.broadcastRepository),
        RepositoryProvider.value(value: widget.bookmarksRepository),
      ],
      child: MultiBlocProvider(
        providers: [
          BlocProvider.value(value: widget.authCubit),
          BlocProvider(create: (_) => ThemeCubit()),
          BlocProvider(create: (_) => LocaleCubit()),
          BlocProvider(
            create: (_) => BookmarksCubit(widget.bookmarksRepository),
          ),
          BlocProvider(
            create: (_) =>
                ResultsCubit(widget.resultsRepository)..loadResults(),
          ),
          BlocProvider.value(value: _syncCubit),
          BlocProvider(
            create: (_) => BroadcastCubit(widget.broadcastRepository)..load(),
          ),
        ],
        child: BlocBuilder<LocaleCubit, Locale>(
          builder: (context, locale) {
            return BlocBuilder<ThemeCubit, ThemeMode>(
              builder: (context, themeMode) {
                return MaterialApp(
                  navigatorKey: rootNavigatorKey,
                  title: 'NucMCQ - New Unique Computers',
                  debugShowCheckedModeBanner: false,
                  theme: AppTheme.lightTheme,
                  darkTheme: AppTheme.darkTheme,
                  themeMode: themeMode,
                  locale: locale,
                  supportedLocales: AppLocalizations.supportedLocales,
                  localizationsDelegates: const [
                    AppLocalizationsDelegate(),
                    GlobalMaterialLocalizations.delegate,
                    GlobalWidgetsLocalizations.delegate,
                    GlobalCupertinoLocalizations.delegate,
                  ],
                  builder: (context, child) => ValueListenableBuilder<UpdateInfo?>(
                    valueListenable: requiredUpdate,
                    builder: (context, info, _) => Stack(
                      children: [
                        Positioned.fill(child: child ?? const SizedBox.shrink()),
                        if (info != null)
                          Positioned.fill(child: RequiredUpdateScreen(info: info)),
                      ],
                    ),
                  ),
                  home: _AuthGate(
                    broadcastRepository: widget.broadcastRepository,
                    onAuthenticated: _onAuthenticated,
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }
}

class _AccountDeactivatedScreen extends StatelessWidget {
  const _AccountDeactivatedScreen({required this.identity});

  final StudentIdentity identity;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.block_rounded,
                size: 72,
                color: Colors.redAccent,
              ),
              const SizedBox(height: 20),
              const Text(
                'Account deactivated',
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              const Text(
                'Your account has been deactivated. Please contact the administrator.',
              ),
              const SizedBox(height: 8),
              Text(
                'Contact: ${identity.supportEmail ?? 'the administrator'}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () => context.read<AuthCubit>().signOut(),
                child: const Text('Sign out'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AuthGate extends StatelessWidget {
  const _AuthGate({required this.broadcastRepository, this.onAuthenticated});

  final BroadcastRepository broadcastRepository;
  final VoidCallback? onAuthenticated;

  @override
  Widget build(BuildContext context) {
    return BlocListener<AuthCubit, AuthState>(
      listener: (context, state) {
        if (state is AuthUnauthenticated) {
          // Results are per-user on disk; unsynced ones stay under that
          // user's key. Detach so the next account never sees them.
          context.read<ResultsRepository>().setOwner(null);
          context.read<ResultsCubit>().reset();
          context.read<BroadcastCubit>().reset();
          rootNavigatorKey.currentState?.popUntil((route) => route.isFirst);
        } else if (state is AuthDeactivated || state is AuthUnauthorized) {
          context.read<ResultsRepository>().setOwner(null);
          context.read<ResultsCubit>().reset();
          rootNavigatorKey.currentState?.popUntil((route) => route.isFirst);
        } else if (state is AuthAuthenticated) {
          final repo = context.read<ResultsRepository>();
          final cubit = context.read<ResultsCubit>();
          repo
              .setOwner(state.identity.authUserId)
              .then((_) => cubit.loadResults(refreshFromCloud: true));
          context.read<BroadcastCubit>().load();
          onAuthenticated?.call();
        }
      },
      child: BlocBuilder<AuthCubit, AuthState>(
        builder: (context, state) {
          final Widget child = switch (state) {
            AuthUnknown() ||
            AuthChecking() => const _SplashScreen(key: ValueKey('splash')),
            AuthSigningIn() ||
            AuthUnauthenticated() => const LoginScreen(key: ValueKey('login')),
            AuthUnauthorized(:final identity) => UnauthorizedScreen(
              key: const ValueKey('unauthorized'),
              identity: identity,
            ),
            AuthDeactivated(:final identity) => _AccountDeactivatedScreen(
              identity: identity,
            ),
            AuthAuthenticated(:final identity) => HomeShell(
              key: const ValueKey('home'),
              identity: identity,
              broadcastRepository: broadcastRepository,
            ),
          };

          return AnimatedSwitcher(
            duration: const Duration(milliseconds: 350),
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeInCubic,
            transitionBuilder: (child, animation) {
              return FadeTransition(opacity: animation, child: child);
            },
            child: child,
          );
        },
      ),
    );
  }
}

class _SplashScreen extends StatelessWidget {
  const _SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(color: AppColors.googleBlue),
        child: const Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.school_rounded, size: 64, color: Colors.white),
              SizedBox(height: 16),
              Text(
                'New Unique Computers',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 24),
              CircularProgressIndicator(
                valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
