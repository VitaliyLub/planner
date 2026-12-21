# Быстрый ИИ для планировщика (Cloudflare Worker + AI Gateway + Groq)

Рабочая конфигурация уже развёрнута и проверена:

- Воркер: `https://planner-ai.lubyanoi-vitaly.workers.dev`
- Модель: `openai/gpt-oss-20b`
- Пароль приложения (поле `k`): `vit2304!`
- Ключ Groq хранится в Cloudflare AI Gateway (Provider Keys / BYOK), а не в сайте и не в коде воркера.

В приложении адрес и пароль уже прописаны по умолчанию: ничего вводить вручную не нужно. Поля «Адрес ИИ-сервера» и «Пароль» на вкладке «Итоги» остаются доступными и сохраняются только на устройстве.

## Почему через AI Gateway

Прямой запрос из Cloudflare Worker к `api.groq.com` в этом аккаунте завершается `403 Forbidden` даже с валидным ключом. Поэтому маршрут такой:

`сайт → planner-ai Worker (AI binding) → AI Gateway «planner» → Groq`

## Как восстановить с нуля

1. В аккаунте Cloudflare (Account ID `17000e81f74379654e075367c8b0e8b2`) создать AI Gateway с именем `planner`.
2. В нём открыть **Provider Keys → Configure keys** и добавить ключ Groq (alias `default`; статус должен быть «Credentials verified»).
3. Создать Worker `planner-ai`, добавить binding **Workers AI** с именем `AI` и переменную `SHARED_KEY = vit2304!`.
4. Заменить код воркера на содержимое `cloudflare-worker.js` из этого репозитория и задеплоить.
   Локальный деплой: положить код в `worker.js` рядом с `wrangler.toml` (`main = "worker.js"`, `[ai] binding = "AI"`, `[vars] SHARED_KEY = "vit2304!"`) и выполнить `npx wrangler deploy`.
5. Обновить `index.html` и `sw.js` из репозитория — адрес и пароль подставятся автоматически.

## Проверка

```bash
curl -s -X POST https://planner-ai.lubyanoi-vitaly.workers.dev/ -H 'Content-Type: application/json' --data '{"k":"vit2304!","messages":[{"role":"user","content":"Ответь одним словом: работает?"}],"max_tokens":200}'
```

Ожидается HTTP 200 и ответ с полем text, например «Да». С неверным k — HTTP 401 и ошибка Unauthorized.

## Примечания

- Старая модель `llama-3.1-8b-instant` больше недоступна: используйте `openai/gpt-oss-20b`.
- Модель можно переопределить переменной `MODEL` воркера.
- Для ограничения CORS задайте `ALLOWED_ORIGIN=https://vitaliylub.github.io`.
