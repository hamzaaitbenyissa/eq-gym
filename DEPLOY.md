# Deploying EQ Gym to Google Cloud Run

We have automated the deployment process using a `Makefile`. Follow these steps to ship your app.

## Prerequisites

1.  **Google Cloud Project**: Ensure you have a project created.
2.  **Enable APIs**:
    ```bash
    gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
    ```
3.  **Authenticate**:
    ```bash
    gcloud auth login
    gcloud config set project [YOUR_PROJECT_ID]
    ```

## 1. Configure Project ID

Open `backend/.env` and ensure `GOOGLE_CLOUD_PROJECT` matches your project ID.

```env
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_CLOUD_LOCATION=us-central1
```

## 2. Deploy Everything

Run the following command to build and deploy both services:

```bash
make deploy-all
```

This will:
1.  **Deploy Backend:**
    -   Build backend container.
    -   Push to Container Registry (`gcr.io/your-project/eq-gym-backend`).
    -   Deploy to Cloud Run.
2.  **Fetch Backend URL:**
    -   Automatically get the public URL of the deployed backend.
3.  **Deploy Frontend:**
    -   Build frontend container with `NEXT_PUBLIC_API_URL` set to the backend URL.
    -   Push to Container Registry (`gcr.io/your-project/eq-gym-frontend`).
    -   Deploy to Cloud Run.

## 3. Access Your App

Once complete, the script will output the URL for the **Frontend**. Open that URL in your browser to start practicing!

## Troubleshooting

-   **Permission Errors:** Ensure your user has `Cloud Run Admin`, `Storage Admin`, and `Cloud Build Editor` roles.
-   **Docker Errors:** Ensure `gcloud` is configured correctly for docker auth: `gcloud auth configure-docker`.
