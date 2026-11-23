from fastapi import FastAPI

app = FastAPI(
    title="Stellar AI Service",
    description="AI services for Stellar e-commerce",
    version="1.0.0"
)

@app.get("/health")
def health_check():
    return {
        "status": "success",
        "message": "Stellar AI service is running"
    }
