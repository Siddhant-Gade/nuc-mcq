import assert from 'node:assert/strict';
import test from 'node:test';
import { createStudentSchema, updateStudentSchema } from './student.schema.js';
test('update schema maps empty or null email to null', () => {
    assert.equal(updateStudentSchema.parse({ email: '' }).email, null);
    assert.equal(updateStudentSchema.parse({ email: null }).email, null);
    assert.equal(updateStudentSchema.parse({ email: 'a@b.com' }).email, 'a@b.com');
});
test('create schema still maps empty email to undefined', () => {
    const input = { studentId: '1', name: 'n', instituteId: 'i', batchId: 'b', email: '' };
    assert.equal(createStudentSchema.parse(input).email, undefined);
});
