<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Screens read real data through `queryOptions` in `src/lib/catalog.ts` (keys `"catalog"`) and `src/lib/homeworks.ts` (keys `"homework"`); every fetch still goes through `mockFetch` so the preview switcher can force loading/empty/error. Why: the screens-only sample-data stage is over, but all three states must stay checkable.
- Every list/detail page handles loading, empty, and error explicitly with `components/app/states.tsx`; mock fetches go through `mockFetch` so the preview switcher can force each state. Why: user requires all three states on every screen.
- Roles live in protected `public.user_roles`, populated by the signup trigger and changed only by database administrators; role layouts fetch fresh `meQueryOptions` before navigation. Why: editable metadata and stale route caches must not grant access.
- Students may only ever receive `status = 'approved'` sentences: enforced by RLS plus a DB trigger that forces AI inserts to `pending`, and by `visibleToStudents` on the client. Why: AI sentences stay hidden until a teacher approves them.
- Quiz, blank, label and streak rules are pure functions in `src/lib/{quiz,blank,labels,gamification}.ts`, covered by `src/test/rules.test.ts`. Why: keeps the rules testable without UI.
- AI model calls go only through server functions (`createServerFn`) using `@lovable.dev/ai-gateway`; never from the browser.

- `secure-learning.ts` calls student/membership-checked RPCs: snapshot approved quiz questions, record sequential answers/hints/reviews, derive results, and atomically submit once per attempt. Direct writes to attempts, progress, submissions, learning records and study events are revoked. Why: client correctness flags and counts must never grant progress.
- Card progress records distinct valid word IDs per student/homework and completes once from the actual set size. Why: arbitrary counts cannot inflate learning records.

- Teacher sets, words and the sentence bank use `src/lib/catalog.ts` (Cloud, query keys start with `"catalog"`); sentences live in `bank_sentences` and attach to words via `word_sentence_links` (method/form/score/status). Exact-match links auto-approve, AI links are forced pending by trigger. Why: one sentence can serve many words and students see only approved links.
- Paste parsing/exact linking: pure `paste-parse.ts`, tested. Why: bad lines reported by number, valid lines save.
- Classes, homeworks and quiz submissions use `src/lib/homeworks.ts` (Cloud, keys `"homework"`); a quiz result is one `homework_submissions` row per attempt, and the teacher's roster comes from `class_members`. Why: results must be counted per class member, and students only reach a homework through a class they joined with a code.

- Semantic sentence search lives in `semantic.functions.ts`, uses teacher-authenticated Gemini Embedding 2 native vectors, and only returns owner textbook candidates excluding every existing link. Atomic embedding claims prevent duplicate generation; semantic links require explicit teacher action and validated in-sentence forms. Why: preserve exact matching and keep search private and review-driven.

- '다른 쓰임' AI examples (`ai-examples.functions.ts`): 3 per run, each checked by tags, a second AI grammar listing and `checkUsageExample`; failures discarded, up to 2 retries, logged in `ai_generation_logs`; saved pending with `grammar_tags` via `save_ai_examples`. Why: only learned grammar, teacher approval before students.
- Every teacher always has at least one class: `ClassCodeBanner` in `TeacherShell` calls `ensureTeacherClass()` (once per session) and shows the join code at the top. `NewHomeworkDialog` in `components/app/assign-homework.tsx` is shared by the results page and set detail. Why: students need a code before any homework flow works.
- Improvement metrics use owner-checked database RPCs and `improvement-queries.ts` (catalog keys); `improvement.ts` holds tested arithmetic. Why: aggregate all stored attempts without API row limits or cross-teacher access.
- Search clicks record the first set timestamp before opening SentenceFinder; approved-link triggers track the last connection. Missing historical starts and retry outcomes remain unknown. Why: never estimate improvement metrics.
- Quiz answers persist optional `finalCorrect` before wrong-answer review; improvement retry rates exclude legacy records lacking it. Why: distinguish base-form retries from later review without changing existing scoring.

- Shared branding lives in `components/app/brand.tsx`; mascot media uses a CDN asset pointer and its cropped favicon stays in `public`. Why: keep headers and the landing illustration consistent without shipping large media in the repo.
- Teacher role at signup comes only from `handle_new_user` matching `teacher_code` metadata against private `public.teacher_signup_codes` (no client grants); empty code = student, wrong code rejects signup. Why: users must not self-assign roles.
- `start_quiz_attempt` never returns answers; `quiz_attempt_action` returns `correctAnswer` only after grading and builds hint choices server-side; hinted questions never count as first-try correct. `quiz_excluded_words` mirrors the quiz selection rule for the assign dialog. Why: answers must not leak to the browser and metrics must reflect unaided recall.
- Word forms are classified by rules + irregular verb list in `src/lib/word-forms.ts`, mirrored by DB `classify_word_form`/`irregular_verbs`; keep both lists identical. `word_sentence_links.form_kind` is set by trigger. Why: forms are never decided by AI and the quiz filter must match the card UI.
- Allowed grammar per set = unit 0 + earlier grades + units 1..set unit (`set_grammar_codes`, mirrored by `allowedGrammarCodes`), from the teacher's `teacher_grammar_units` once set up, else `grammar_defaults`. AI examples outside it are rejected; quizzes skip unlearned forms; cards dim them. Why: students only meet grammar they have learned.
- `word-forms.ts` `generateForms`/`FORM_GRAMMAR` (names = `grammar_points.name`); exact links also match irregular forms. Why: rule-based forms only.
- Card back and teacher word card share `components/app/word-back.tsx` (교과서 문장 / 다른 쓰임 max 3 for students / 형태); grammar badges use `set_allowed_grammar` grade/unit. Why: one layout for both views.
