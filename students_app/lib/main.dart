import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

import 'app/student_app.dart';
import 'core/api/api_client.dart';
import 'core/config/app_config.dart';
import 'core/update/update_checker.dart';
import 'core/services/push_notification_service.dart';
import 'features/auth/cubit/auth_cubit.dart';
import 'features/auth/repository/auth_repository.dart';
import 'features/bookmarks/repository/bookmarks_repository.dart';
import 'features/broadcasts/repository/broadcast_repository.dart';
import 'features/question_bank/repository/question_bank_repository.dart';
import 'features/results/repository/results_repository.dart';
import 'features/study_materials/repository/study_materials_repository.dart';
import 'features/sync/repository/sync_repository.dart';
import 'features/test_engine/services/test_generator.dart';
import 'package:google_fonts/google_fonts.dart';
import 'firebase_options.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Disable remote HTTP font downloading to guarantee zero-latency offline font rendering
  GoogleFonts.config.allowRuntimeFetching = false;

  final config = AppConfig.fromEnvironment();
  final questionBankRepository = QuestionBankRepository();

  SupabaseClient? supabase;

  // 1. Parallelize independent startup tasks concurrently
  await Future.wait([
    // A. Firebase initialization
    () async {
      try {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
        FirebaseMessaging.onBackgroundMessage(
          firebaseMessagingBackgroundHandler,
        );
      } catch (e) {
        debugPrint('[Firebase] Init error: $e');
      }
    }(),

    // B. Supabase initialization
    () async {
      if (config.supabaseUrl.isNotEmpty &&
          config.supabasePublicKey.isNotEmpty) {
        try {
          await Supabase.initialize(
            url: config.supabaseUrl,
            publishableKey: config.supabasePublicKey,
          );
          supabase = Supabase.instance.client;
        } catch (_) {
          // Graceful fallback to offline mode if Supabase fails
        }
      }
    }(),

    // C. Offline Question Bank cache loading from SharedPreferences
    questionBankRepository.loadFromCache(),
  ]);

  // API Client with Supabase JWT bearer token
  final dio = createApiClient(
    config,
    () => supabase?.auth.currentSession?.accessToken,
  );

  // Initialize core domain repositories
  final authRepository = AuthRepository(supabase: supabase, dio: dio);
  final broadcastRepository = BroadcastRepository(dio);
  final bookmarksRepository = BookmarksRepository();
  final testGenerator = TestGenerator(questionBankRepository);
  final resultsRepository = ResultsRepository(dio: dio);
  final studyMaterialsRepository = StudyMaterialsRepository(dio: dio);
  final syncRepository = SyncRepository(
    resultsRepository: resultsRepository,
    dio: dio,
  );

  // Register FCM listeners before restoring the session so notification taps
  // received during startup are retained until StudentApp attaches its handler.
  await PushNotificationService.instance.init(dio: dio);

  final authCubit = AuthCubit(authRepository)..restoreSession();

  runApp(
    StudentApp(
      authCubit: authCubit,
      broadcastRepository: broadcastRepository,
      bookmarksRepository: bookmarksRepository,
      questionBankRepository: questionBankRepository,
      testGenerator: testGenerator,
      resultsRepository: resultsRepository,
      studyMaterialsRepository: studyMaterialsRepository,
      syncRepository: syncRepository,
    ),
  );

  // Non-blocking: runs after the first frame once the navigator exists.
  WidgetsBinding.instance.addPostFrameCallback((_) {
    final ctx = rootNavigatorKey.currentContext;
    if (ctx != null) checkForUpdate(ctx, dio);
  });
}
