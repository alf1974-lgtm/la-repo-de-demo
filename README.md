# la-repo-de-demo

## Coding Standards

These standards were finalized by the team and apply to all code in this repository.

---

### Rails Conventions

- Follow **RESTful routes and controllers** throughout. Resources should map cleanly to the seven standard Rails actions (`index`, `show`, `new`, `create`, `edit`, `update`, `destroy`).
- Keep controllers **skinny**: move business logic into models or dedicated service objects. Controllers are responsible for receiving a request, delegating work, and rendering a response — nothing more.

---

### Formatting (Rubocop-compliant)

- **2-space indentation** — no tabs.
- **`snake_case`** for all method and variable names.
- **`CamelCase`** for all class and module names.
- All code must pass Rubocop without offenses. Run `bundle exec rubocop` before opening a pull request.

---

### Parameters & Security

- Always use **strong parameters** (`params.require(...).permit(...)`) for any controller action that writes to the database (`create`, `update`, etc.). Never pass `params` directly to a model.

---

### Associations

- Prefer **`has_many :through`** associations over manual join-table handling wherever a many-to-many relationship exists. Avoid raw SQL or hand-rolled join logic when ActiveRecord associations can express the same intent.

---

### Testing

- Every **model** must have a corresponding **RSpec model spec** covering:
  - All validations (presence, uniqueness, format, etc.)
  - All associations
- Every **API endpoint** must have a corresponding **RSpec request spec** covering the route's behavior.
- Use **FactoryBot** for all test data. Do not use fixtures.
- Write **meaningful edge-case coverage** — do not limit tests to the happy path. Examples of required edge cases include:
  - A student who is enrolled in no courses.
  - A `class_session` that has no grades recorded yet.
  - Any boundary or failure condition relevant to the feature under test.
