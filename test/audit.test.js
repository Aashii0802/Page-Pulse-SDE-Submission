'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { auditUrl } = require('../lib/audit');
const { FetchError } = require('../lib/fetchPage');

test('auditUrl — happy path with a mocked fetch', async () => {
  const fakeFetch = async () => ({
    status: 200,
    responseTimeMs: 42,
    contentType: 'text/html; charset=utf-8',
    body: '<html><head><title>Hi</title></head><body><h1>Hi</h1></body></html>',
  });

  const result = await auditUrl('example.com', { fetchImpl: fakeFetch });

  assert.equal(result.ok, true);
  assert.equal(result.url, 'https://example.com'); // scheme added automatically
  assert.equal(result.report.httpStatus, 200);
  assert.equal(result.report.title, 'Hi');
  assert.equal(result.report.h1Count, 1);
});

test('auditUrl — failure case: invalid URL never reaches the network', async () => {
  let fetchWasCalled = false;
  const fakeFetch = async () => {
    fetchWasCalled = true;
    throw new Error('should not be called');
  };

  const result = await auditUrl('   ', { fetchImpl: fakeFetch });

  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'INVALID_URL');
  assert.equal(fetchWasCalled, false);
});

test('auditUrl — failure case: timeout surfaces as a clean error, not a crash', async () => {
  const fakeFetch = async () => {
    throw new FetchError('TIMEOUT', 'No response within 8000ms');
  };

  const result = await auditUrl('slow-site.example', { fetchImpl: fakeFetch });

  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'TIMEOUT');
});

test('auditUrl — failure case: non-HTML response is reported, not thrown', async () => {
  const fakeFetch = async () => ({
    status: 200,
    responseTimeMs: 15,
    contentType: 'application/pdf',
    body: '%PDF-1.4 ...',
  });

  const result = await auditUrl('example.com/file.pdf', { fetchImpl: fakeFetch });

  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'NON_HTML_RESPONSE');
  assert.equal(result.report.httpStatus, 200);
});
