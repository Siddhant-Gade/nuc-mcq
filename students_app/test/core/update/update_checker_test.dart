import 'package:flutter_test/flutter_test.dart';
import 'package:student_app/core/update/update_checker.dart';

void main() {
  test('compareVersions', () {
    expect(compareVersions('1.0.2', '1.0.2'), 0);
    expect(compareVersions('1.0.1', '1.0.2'), lessThan(0));
    expect(compareVersions('1.1.0', '1.0.9'), greaterThan(0));
    expect(compareVersions('1.0.2+3', '1.0.2'), 0);
    expect(compareVersions('1.0', '1.0.0'), 0);
    expect(compareVersions('2', '1.9.9'), greaterThan(0));
    expect(compareVersions('1.0.10', '1.0.9'), greaterThan(0));
  });
}
