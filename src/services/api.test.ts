import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  askTutor,
  debugCode,
  deleteHistoryItem,
  explainCode,
  fetchHistory,
  generateCode,
  sendChatMessage,
} from './api';

test('retorna ApiError(not_configured) no modo custom quando não há URL configurada', async () => {
  await assert.rejects(
    () =>
      sendChatMessage(
        {
          message: 'Como criar uma API Flask?',
          history: [],
          model: 'gpt-4o-mini',
          saveHistory: true,
        },
        { backendMode: 'custom', baseUrl: '' },
      ),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.type, 'not_configured');
      return true;
    },
  );

  await assert.rejects(
    () => fetchHistory({ backendMode: 'custom', baseUrl: '   ' }),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.type, 'not_configured');
      return true;
    },
  );
});

test('usa mesma origem (/api/*) no modo integrated', async () => {
  let capturedUrl = '';
  const integratedFetch = (async (input: RequestInfo | URL) => {
    capturedUrl = String(input);
    return new Response(JSON.stringify({ items: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as unknown as typeof fetch;

  const res = await fetchHistory({ backendMode: 'integrated', fetchImpl: integratedFetch });
  assert.equal(capturedUrl, '/api/history');
  assert.deepEqual(res.items, []);
});

test('retorna ApiError(network) quando fetch falha por rede', async () => {
  const failingFetch = (async () => {
    throw new TypeError('fetch failed');
  }) as unknown as typeof fetch;

  await assert.rejects(
    () =>
      generateCode(
        {
          description: 'Função para validar CPF',
          language: 'Python',
          complexity: 'Iniciante',
          model: 'gemini-4-hydrogen',
        },
        { backendMode: 'integrated', fetchImpl: failingFetch },
      ),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.type, 'network');
      return true;
    },
  );
});

test('retorna ApiError(http) quando backend responde com status 500', async () => {
  const errorFetch = (async () =>
    new Response(JSON.stringify({ error: 'Falha interna na API' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })) as unknown as typeof fetch;

  await assert.rejects(
    () =>
      debugCode(
        {
          code: 'print(x)',
          error: 'NameError',
          language: 'Python',
          model: 'gemini-4-hydrogen',
        },
        { backendMode: 'custom', baseUrl: 'http://localhost:5000', fetchImpl: errorFetch },
      ),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.type, 'http');
      assert.equal(err.status, 500);
      assert.match(err.message, /Falha interna na API/);
      return true;
    },
  );
});

test('retorna ApiError(invalid_response) quando JSON não atende ao contrato', async () => {
  const invalidFetch = (async () =>
    new Response(JSON.stringify({ wrongField: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })) as unknown as typeof fetch;

  await assert.rejects(
    () =>
      explainCode(
        {
          code: 'def soma(a, b): return a + b',
          language: 'Python',
          model: 'gemini-4-hydrogen',
        },
        { backendMode: 'integrated', fetchImpl: invalidFetch },
      ),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.type, 'invalid_response');
      return true;
    },
  );
});

test('envia payload correto e retorna dados válidos para tutor e histórico', async () => {
  let capturedUrl = '';
  let capturedMethod = '';

  const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedMethod = init?.method ?? 'GET';

    if (capturedUrl.endsWith('/api/tutor')) {
      return new Response(JSON.stringify({ answer: 'Use decorators com `@app.route`.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (capturedUrl.endsWith('/api/history/abc-123') && capturedMethod === 'DELETE') {
      return new Response(JSON.stringify({ deleted: true, id: 'abc-123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({
        items: [
          {
            id: 'abc-123',
            title: 'API REST Flask',
            createdAt: '2026-12-05T10:00:00Z',
            type: 'chat',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as unknown as typeof fetch;

  const tutorResult = await askTutor(
    {
      language: 'Python',
      level: 'Intermediário',
      mode: 'example',
      question: 'Como criar rotas no Flask?',
      model: 'gemini-4-hydrogen',
    },
    { backendMode: 'custom', baseUrl: 'http://localhost:5000/', fetchImpl: okFetch },
  );
  assert.equal(capturedUrl, 'http://localhost:5000/api/tutor');
  assert.equal(tutorResult.answer, 'Use decorators com `@app.route`.');

  const historyResult = await fetchHistory({
    backendMode: 'custom',
    baseUrl: 'http://localhost:5000',
    fetchImpl: okFetch,
  });
  assert.equal(historyResult.items.length, 1);
  assert.equal(historyResult.items[0].id, 'abc-123');

  const deletedResult = await deleteHistoryItem('abc-123', {
    backendMode: 'custom',
    baseUrl: 'http://localhost:5000',
    fetchImpl: okFetch,
  });
  assert.equal(deletedResult.deleted, true);
});
