FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
ENV PORT=8080 WORKER_MODE=gcloud_serverless WORKER_NODE_ID=gcloud-run-us WORKER_REGION=us-central1 WORKER_MAX_CONCURRENCY=4
EXPOSE 8080
CMD ["python3", "app.py"]
