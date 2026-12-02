"""Shared core for Prior_Auth, AI-assisted prior authorization review on Databricks.

Used by three runtimes:
  * the Databricks App (FastAPI backend + LangGraph orchestrator),
  * the four MLflow ResponsesAgent models on Model Serving,
  * the Lakeflow Jobs (reference refresh, batch evaluation).

Author: Prajjawal. Third-party notices: see THIRD_PARTY_NOTICES.md.
"""

__version__ = "1.0.0"
