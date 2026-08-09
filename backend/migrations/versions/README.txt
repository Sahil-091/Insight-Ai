No migration files are checked in yet.

alembic isn't installed in the sandbox this project was built in, so rather
than hand-write a 0001_initial.py that *claims* to match app/models/user.py
and app/models/dataset.py without ever being run through Alembic's own
diffing engine, this directory is left for you to generate for real:

    pip install -r requirements.txt
    createdb insight_ai   # or otherwise stand up a real Postgres instance
    export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/insight_ai
    alembic revision --autogenerate -m "initial schema"
    alembic upgrade head

That first `alembic revision --autogenerate` inspects the real models
(User, Dataset) against the real database and writes a migration that's
guaranteed to match, which a hand-crafted file free-hand here couldn't
promise.
