import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from './db.ts';

test('persiste conversas, mensagens e ferramentas no SQLite e remove com cascade', () => {
  const db = createDatabase(':memory:');

  try {
    assert.equal(db.getCount(), 0);
    assert.deepEqual(db.listHistory(), []);

    const chatSaved = db.saveChatTurn({
      conversationId: 'conv-teste-1',
      title: 'API Flask com SQLite',
      userMessage: 'Como conectar Flask ao SQLite?',
      assistantReply: 'Use o módulo sqlite3 da biblioteca padrão do Python.',
      historyBefore: [
        { role: 'assistant', content: 'Olá! Sou o DevCopilot AI.' },
      ],
    });

    assert.equal(chatSaved.conversationId, 'conv-teste-1');
    assert.equal(db.getCount(), 1);

    const toolSaved = db.saveToolRecord({
      title: 'Validador de CPF em Python',
      type: 'generator',
      language: 'Python',
      preview: 'Função para validar dígitos verificadores de CPF',
      payload: {
        request: { description: 'Validador de CPF', language: 'Python', complexity: 'Intermediário' },
        response: { code: 'def validar_cpf(cpf: str) -> bool: ...', language: 'Python' },
      },
    });

    assert.equal(db.getCount(), 2);

    const allItems = db.listHistory();
    assert.equal(allItems.length, 2);

    const chatDetail = db.getHistoryById('conv-teste-1');
    assert.ok(chatDetail);
    assert.equal(chatDetail.type, 'chat');
    assert.equal(chatDetail.messages?.length, 3);
    assert.equal(chatDetail.messages?.[1].content, 'Como conectar Flask ao SQLite?');

    const toolDetail = db.getHistoryById(toolSaved.id);
    assert.ok(toolDetail);
    assert.equal(toolDetail.type, 'generator');
    assert.ok(toolDetail.payload);

    assert.equal(db.deleteHistoryById('conv-teste-1'), true);
    assert.equal(db.getHistoryById('conv-teste-1'), null);
    assert.equal(db.getCount(), 1);
  } finally {
    db.close();
  }
});
