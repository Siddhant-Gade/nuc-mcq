import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:student_app/features/question_bank/models/question_model.dart';
import 'package:student_app/features/results/models/test_result_model.dart';
import 'package:student_app/features/results/repository/results_repository.dart';
import 'package:student_app/features/test_engine/cubit/test_engine_cubit.dart';
import 'package:student_app/features/test_engine/services/test_generator.dart';

class _CountingRepo extends ResultsRepository {
  _CountingRepo({this.fail = false});
  bool fail;
  int saves = 0;

  @override
  Future<void> saveResult(TestResultModel result) async {
    if (fail) throw Exception('disk full');
    saves++;
    return super.saveResult(result);
  }
}

GeneratedTest _test() => GeneratedTest(
      testId: 't',
      mode: TestMode.exam,
      questions: const [
        QuestionModel(
          id: 'q_1',
          topic: QuestionTopic.os,
          questionText: 'Q',
          options: ['A', 'B', 'C', 'D'],
          correctOptionIndex: 0,
          explanation: 'E',
        ),
      ],
      durationMinutes: 1,
      blueprintVersion: '1',
      questionBankVersion: '1',
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('timer is deadline-based: syncTimer auto-submits once the deadline passed', () async {
    var now = DateTime(2026, 1, 1, 10);
    final repo = _CountingRepo();
    final cubit = TestEngineCubit(
        test: _test(), resultsRepository: repo, now: () => now);

    now = now.add(const Duration(seconds: 20));
    cubit.syncTimer();
    expect(cubit.state.remainingSeconds, 40);
    expect(cubit.state.status, TestExecutionStatus.inProgress);

    // App was backgrounded past the deadline.
    now = now.add(const Duration(minutes: 5));
    cubit.syncTimer();
    await Future<void>.delayed(Duration.zero);
    await Future<void>.delayed(Duration.zero);
    expect(cubit.state.status, TestExecutionStatus.completed);
    expect(repo.saves, 1);
    await cubit.close();
  });

  test('submitTest is guarded against double submission', () async {
    final repo = _CountingRepo();
    final cubit = TestEngineCubit(test: _test(), resultsRepository: repo);
    final results = await Future.wait([cubit.submitTest(), cubit.submitTest()]);
    expect(results.where((r) => r != null).length, 1);
    expect(await cubit.submitTest(), isNull);
    expect(repo.saves, 1);
    await cubit.close();
  });

  test('saveResult failure reverts to inProgress with submitError', () async {
    final repo = _CountingRepo(fail: true);
    final cubit = TestEngineCubit(test: _test(), resultsRepository: repo);
    expect(await cubit.submitTest(), isNull);
    expect(cubit.state.status, TestExecutionStatus.inProgress);
    expect(cubit.state.submitError, 'submitFailed');

    repo.fail = false;
    expect(await cubit.submitTest(), isNotNull);
    expect(cubit.state.status, TestExecutionStatus.completed);
    await cubit.close();
  });
}
