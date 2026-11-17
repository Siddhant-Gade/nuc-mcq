import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:student_app/features/results/models/test_result_model.dart';
import 'package:student_app/features/results/repository/results_repository.dart';
import 'package:student_app/features/test_engine/services/test_generator.dart';

void main() {
  syncingResetTests();
  ownerScopingTests();
  group('ResultsRepository', () {
    late ResultsRepository repository;

    setUp(() {
      SharedPreferences.setMockInitialValues({});
      repository = ResultsRepository();
    });

    test('saves test results and computes student stats accurately', () async {
      final result1 = TestResultModel(
        clientEventId: 'EVT_001',
        testId: 'EXAM_001',
        testMode: TestMode.exam,
        questionBankVersion: '1.0.0',
        blueprintVersion: '1.0.0',
        totalQuestions: 25,
        correctCount: 20,
        wrongCount: 5,
        score: 20,
        wrongQuestionIds: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'],
        completedAt: DateTime.now(),
        timeTakenSeconds: 900,
        syncStatus: SyncStatus.pending,
      );

      final result2 = TestResultModel(
        clientEventId: 'EVT_002',
        testId: 'PRAC_001',
        testMode: TestMode.practice,
        questionBankVersion: '1.0.0',
        blueprintVersion: '1.0.0',
        totalQuestions: 10,
        correctCount: 4,
        wrongCount: 6,
        score: 4,
        wrongQuestionIds: ['Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11'],
        completedAt: DateTime.now(),
        timeTakenSeconds: 300,
        syncStatus: SyncStatus.pending,
      );

      await repository.saveResult(result1);
      await repository.saveResult(result2);

      final all = await repository.getAllResults();
      expect(all.length, 2);

      final stats = await repository.getStudentStats();
      expect(stats.totalTests, 2);
      expect(stats.examCount, 1);
      expect(stats.practiceCount, 1);
      expect(stats.passCount, 1); // 20/25 is 80% (>= 50%) while 4/10 is 40% (< 50%)
      expect(stats.pendingSyncCount, 2);

      // Update sync status
      await repository.updateSyncStatus('EVT_001', SyncStatus.synced);
      final pending = await repository.getPendingResults();
      expect(pending.length, 1);
      expect(pending.first.clientEventId, 'EVT_002');
    });

    test('mergeCloudResults deduplicates and preserves pending offline tests', () async {
      final localPending = TestResultModel(
        clientEventId: 'LOCAL_PENDING',
        testId: 'PRAC_001',
        testMode: TestMode.practice,
        questionBankVersion: '1.0.0',
        blueprintVersion: '1.0.0',
        totalQuestions: 10,
        correctCount: 8,
        wrongCount: 2,
        score: 8,
        wrongQuestionIds: const ['Q1', 'Q2'],
        completedAt: DateTime.now().subtract(const Duration(minutes: 5)),
        timeTakenSeconds: 300,
        syncStatus: SyncStatus.pending,
      );

      await repository.saveResult(localPending);

      final cloudItem1 = TestResultModel(
        clientEventId: 'CLOUD_001',
        testId: 'EXAM_001',
        testMode: TestMode.exam,
        questionBankVersion: '1.0.0',
        blueprintVersion: '1.0.0',
        totalQuestions: 25,
        correctCount: 22,
        wrongCount: 3,
        score: 22,
        wrongQuestionIds: const ['Q3', 'Q4', 'Q5'],
        completedAt: DateTime.now().subtract(const Duration(days: 1)),
        timeTakenSeconds: 850,
        syncStatus: SyncStatus.synced,
      );

      final cloudItem2 = TestResultModel(
        clientEventId: 'LOCAL_PENDING', // Server has processed this clientEventId
        testId: 'PRAC_001',
        testMode: TestMode.practice,
        questionBankVersion: '1.0.0',
        blueprintVersion: '1.0.0',
        totalQuestions: 10,
        correctCount: 8,
        wrongCount: 2,
        score: 8,
        wrongQuestionIds: const ['Q1', 'Q2'],
        completedAt: DateTime.now().subtract(const Duration(minutes: 5)),
        timeTakenSeconds: 300,
        syncStatus: SyncStatus.synced,
      );

      await repository.mergeCloudResults([cloudItem1, cloudItem2]);

      final all = await repository.getAllResults();
      expect(all.length, 2);
      expect(all.any((r) => r.clientEventId == 'CLOUD_001'), isTrue);
      expect(all.firstWhere((r) => r.clientEventId == 'LOCAL_PENDING').syncStatus, SyncStatus.synced);
      
      final pending = await repository.getPendingResults();
      expect(pending.isEmpty, isTrue);
    });

    test('clear wipes in-memory and local durable cache', () async {
      final result = TestResultModel(
        clientEventId: 'EVT_TO_CLEAR',
        testId: 'EXAM_CLEAR',
        testMode: TestMode.exam,
        questionBankVersion: '1.0.0',
        blueprintVersion: '1.0.0',
        totalQuestions: 25,
        correctCount: 20,
        wrongCount: 5,
        score: 20,
        wrongQuestionIds: const [],
        completedAt: DateTime.now(),
        timeTakenSeconds: 600,
        syncStatus: SyncStatus.synced,
      );

      await repository.saveResult(result);
      expect((await repository.getAllResults()).length, 1);

      await repository.clear();
      expect((await repository.getAllResults()).isEmpty, isTrue);
      final stats = await repository.getStudentStats();
      expect(stats.totalTests, 0);
    });
  });
}

void syncingResetTests() {
  test('results persisted as syncing are reset to pending on load and counted', () async {
    final stuck = TestResultModel(
      clientEventId: 'EVT_STUCK',
      testId: 'T',
      testMode: TestMode.exam,
      questionBankVersion: '1',
      blueprintVersion: '1',
      totalQuestions: 1,
      correctCount: 1,
      wrongCount: 0,
      score: 1,
      wrongQuestionIds: const [],
      completedAt: DateTime(2026, 1, 1),
      timeTakenSeconds: 10,
      syncStatus: SyncStatus.syncing,
    );
    SharedPreferences.setMockInitialValues({});
    final writer = ResultsRepository();
    await writer.saveResult(stuck);

    final reader = ResultsRepository(); // fresh instance = cold start
    final all = await reader.getAllResults();
    expect(all.single.syncStatus, SyncStatus.pending);
    expect((await reader.getPendingResults()).length, 1);
    expect((await reader.getStudentStats()).pendingSyncCount, 1);

    await reader.clearSynced();
    expect((await reader.getPendingResults()).length, 1);
  });
}

void ownerScopingTests() {
  TestResultModel make(String id) => TestResultModel(
        clientEventId: id,
        testId: 'T',
        testMode: TestMode.exam,
        questionBankVersion: '1',
        blueprintVersion: '1',
        totalQuestions: 1,
        correctCount: 1,
        wrongCount: 0,
        score: 1,
        wrongQuestionIds: const [],
        completedAt: DateTime(2026, 1, 1),
        timeTakenSeconds: 10,
        syncStatus: SyncStatus.pending,
      );

  test('results are isolated per owner; null owner is empty', () async {
    SharedPreferences.setMockInitialValues({});
    final repo = ResultsRepository();
    await repo.setOwner('student-a');
    await repo.saveResult(make('A1'));

    await repo.setOwner(null);
    expect(await repo.getAllResults(), isEmpty);

    await repo.setOwner('student-b');
    expect(await repo.getAllResults(), isEmpty);
    await repo.saveResult(make('B1'));

    await repo.setOwner('student-a');
    final a = await repo.getAllResults();
    expect(a.map((r) => r.clientEventId), ['A1']);
  });

  test('legacy device-wide results migrate to the first owner only', () async {
    SharedPreferences.setMockInitialValues({});
    final legacyWriter = ResultsRepository(); // defaults to legacy key
    await legacyWriter.saveResult(make('OLD'));

    final repo = ResultsRepository();
    await repo.setOwner('student-a');
    expect((await repo.getAllResults()).single.clientEventId, 'OLD');

    await repo.setOwner('student-b');
    expect(await repo.getAllResults(), isEmpty);
  });
}
