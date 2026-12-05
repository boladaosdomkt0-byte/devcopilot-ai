# DevCopilot AI

> **Seu copiloto inteligente para programar melhor.**

Aplicação SaaS full-stack em **React + TypeScript + Tailwind CSS + Express + SQLite**, com backend integrado e banco de dados persistente (`data/devcopilot.db`) prontos para uso imediato, além de suporte opcional a um servidor Python Flask externo.

---

## Visão Geral do Produto

O **DevCopilot AI** reúne cinco ferramentas especializadas para o fluxo de desenvolvimento de software:

1. **Visão geral (`/`)**: Painel inicial com acesso rápido às ferramentas e sugestões clicáveis de início rápido.
2. **Chat IA (`/chat`)**: Conversação contextualizada com lista de conversas, renderização em Markdown, blocos de código com destaque de sintaxe e atalho de teclado (`Enter` envia, `Shift+Enter` quebra linha).
3. **Gerador de código (`/generator`)**: Geração de código por linguagem e nível de complexidade, com opção de explicação integrada.
4. **Debug IA (`/debug`)**: Análise de erros a partir do código e stack trace, retornando problema, causa, explicação, correção, código corrigido e recomendações.
5. **Explicador de código (`/explain`)**: Decomposição em passo a passo, lógica, funções individuais e resumo final.
6. **Tutor de programação (`/tutor`)**: Aprendizado interativo por linguagem, nível e modo (`Fazer pergunta`, `Pedir exemplo`, `Aprender conceito`, `Pedir exercício`).
7. **Histórico (`/history`)**: Listagem, filtro, reabertura e exclusão de registros salvos no banco SQLite.
8. **Configurações (`/settings`)**: Alternância entre backend integrado (Express + SQLite) e servidor externo (Python Flask), escolha do modelo de IA, tema escuro/claro, modo compacto e persistência de histórico.

---

## Instalação e Execução

### Pré-requisitos
- Node.js 22+ e npm

### Passos
```bash
# Instalar dependências
npm install

# Executar aplicação full-stack (Express + Vite + SQLite na porta 3000)
npm run dev

# Verificar tipagem TypeScript
npm run lint

# Gerar build de produção e executar
npm run build
npm start

# Executar testes unitários da camada de serviços e do banco SQLite
npx --yes tsx --test src/services/api.test.ts src/server/db.test.ts
```

---

## Backend e Banco de Dados

- **Modo integrado (padrão)**: `server.ts` executa Express na porta `3000`, persiste conversas e análises no SQLite (`data/devcopilot.db`) via `src/server/db.ts` e processa requisições de IA no servidor (`src/server/ai.ts`) usando `GEMINI_API_KEY` (ou `OPENAI_API_KEY` caso configurada).
- **Modo externo (opcional)**: Caso deseje conectar um servidor Python Flask separado, acesse **Configurações (`/settings`)**, selecione **Servidor externo (Python Flask)** e informe a URL (ou configure `VITE_API_BASE_URL` no `.env`).

---

## Contrato de Endpoints Esperados no Backend Flask

Certifique-se de habilitar CORS no Flask (ex.: com `flask-cors`) para aceitar requisições da origem do frontend e retornar `Content-Type: application/json`.

### 1. `POST /api/chat`
**Entrada (JSON):**
```json
{
  "message": "Como criar uma API REST com Flask?",
  "history": [
    { "role": "assistant", "content": "Olá! Sou o DevCopilot AI..." }
  ],
  "conversationId": "conv-1700000000",
  "model": "gpt-4o-mini",
  "saveHistory": true
}
```
**Saída esperada (JSON):**
```json
{
  "reply": "Para criar uma API REST com Flask, instale o pacote `flask` e defina rotas com `@app.route`...",
  "conversationId": "conv-1700000000",
  "title": "API REST com Flask",
  "createdAt": "2026-12-05T12:00:00Z"
}
```

### 2. `POST /api/generate`
**Entrada (JSON):**
```json
{
  "description": "Função em Python que valide um e-mail e retorne status e mensagem",
  "language": "Python",
  "complexity": "Intermediário",
  "model": "gpt-4o-mini"
}
```
**Saída esperada (JSON):**
```json
{
  "code": "import re\n\ndef validar_email(email: str) -> dict:\n    ...",
  "language": "Python",
  "summary": "Função de validação com expressão regular e retorno tipado.",
  "explanation": "Opcional: explicação textual retornada junto ao código."
}
```

### 3. `POST /api/debug`
**Entrada (JSON):**
```json
{
  "code": "items = None\nprint(len(items))",
  "error": "TypeError: object of type 'NoneType' has no len()",
  "language": "Python",
  "model": "gpt-4o-mini"
}
```
**Saída esperada (JSON):**
```json
{
  "problemIdentified": "Chamada de len() sobre um objeto None.",
  "possibleCause": "A variável items não foi inicializada como lista antes da leitura.",
  "explanation": "Em Python, NoneType não implementa __len__...",
  "fixSuggestion": "Garanta que items seja uma lista ou verifique se é None antes de chamar len().",
  "fixedCode": "items = items or []\nprint(len(items))",
  "recommendations": [
    "Adicione type hints nas funções para detectar retornos opcionais.",
    "Valide entradas nulas logo no início da função."
  ]
}
```

### 4. `POST /api/explain`
**Entrada (JSON):**
```json
{
  "code": "def fatorial(n):\n    return 1 if n <= 1 else n * fatorial(n - 1)",
  "language": "Python",
  "model": "gpt-4o-mini"
}
```
**Saída esperada (JSON):**
```json
{
  "stepByStep": [
    "1. A função recebe um inteiro n.",
    "2. Verifica o caso base n <= 1 e retorna 1.",
    "3. Caso contrário, multiplica n por fatorial(n - 1)."
  ],
  "logicExplanation": "Implementa o cálculo de fatorial por recursão direta...",
  "functionsExplanation": [
    {
      "name": "fatorial(n)",
      "description": "Calcula recursivamente o fatorial de n."
    }
  ],
  "finalSummary": "Função recursiva concisa adequada para valores pequenos de n."
}
```

### 5. `POST /api/tutor`
**Entrada (JSON):**
```json
{
  "language": "Python",
  "level": "Iniciante",
  "mode": "example",
  "question": "Como usar list comprehension?",
  "model": "gpt-4o-mini"
}
```
*(Valores possíveis de `mode`: `"question"`, `"example"`, `"concept"`, `"exercise"`)*

**Saída esperada (JSON):**
```json
{
  "answer": "## List Comprehension em Python\n\nVeja um exemplo prático:\n\n```python\nquadrados = [x ** 2 for x in range(5)]\n```"
}
```

### 6. `GET /api/history`
**Saída esperada (JSON):**
```json
{
  "items": [
    {
      "id": "hist-001",
      "title": "API REST com Flask",
      "createdAt": "2026-12-05T12:00:00Z",
      "type": "chat",
      "preview": "Como criar uma API REST com Flask?",
      "language": "Python"
    }
  ]
}
```
*(Valores possíveis de `type`: `"chat"`, `"generator"`, `"debug"`, `"explain"`, `"tutor"`)*

### 7. `DELETE /api/history/:id`
**Saída esperada (JSON):**
```json
{
  "deleted": true,
  "id": "hist-001"
}
```

---

## Próximas Etapas (Backend Flask + OpenAI)

1. Criar projeto Python Flask com `flask`, `flask-cors`, `openai` e `python-dotenv`.
2. Configurar `OPENAI_API_KEY` apenas em variáveis de ambiente no servidor Flask.
3. Implementar os sete endpoints acima utilizando `client.responses.create` ou `client.chat.completions.create` com Structured Outputs / JSON Schema para `/api/debug` e `/api/explain`.
4. Persistir o histórico em banco de dados (SQLite/PostgreSQL) associado ao usuário autenticado.
5. Conectar o frontend informando a URL do Flask em **Configurações**.
