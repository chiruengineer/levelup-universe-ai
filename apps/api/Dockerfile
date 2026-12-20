FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export PIP_CERT=/run/secrets/ca; fi; pip install --no-cache-dir -r requirements.txt
COPY --chown=nobody:nogroup . .
USER nobody
CMD ["sh","-c","alembic upgrade head && exec uvicorn main:app --host 0.0.0.0"]
