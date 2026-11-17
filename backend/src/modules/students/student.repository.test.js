import assert from 'node:assert/strict';
import test from 'node:test';
import { PgDialect } from 'drizzle-orm/pg-core';
import { DrizzleStudentRepository } from './student.repository.js';
test('cleanupAuthUsers guards shared auth rows and uses a savepoint', async () => {
    const dialect = new PgDialect();
    const statements = [];
    const tx = { execute: async (query) => { statements.push(dialect.sqlToQuery(query).sql); } };
    await new DrizzleStudentRepository({}).cleanupAuthUsers(tx, 'sid', { deleteId: 'uid', emails: ['a@b.com'] });
    assert.match(statements[0], /SAVEPOINT auth_cleanup/);
    assert.match(statements[1], /admin_users/);
    assert.match(statements[1], /sp\.id <> /);
    assert.match(statements[1], /sa\.student_profile_id <> /);
    assert.match(statements[2], /RELEASE SAVEPOINT/);
});
