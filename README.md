<img width="1524" height="699" alt="image" src="https://github.com/user-attachments/assets/849ee967-6929-401e-b2d6-2cfa945b1b16" />
# 🌾 AgriMind

AgriMind is an AI-powered smart agriculture platform built for **Smart India Hackathon (SIH)**. It helps farmers make data-driven decisions about what to grow and how to protect their crops, combining a crop recommendation engine, a plant disease detector, and a conversational AI assistant into one platform.

> **Status:** MVP / hackathon build. See [Limitations & Future Work](#limitations--future-work) for what's not yet production-ready.

---

## Features

- **🌱 Crop Recommendation** — Suggests the top 3 best-fit crops based on environmental and soil conditions (temperature, humidity, sunlight, pH, rainfall, soil moisture).
- **🔍 Explainable Recommendations (SHAP)** — Every recommendation is paired with a SHAP-based explanation showing *which* factors drove the prediction, and by how much.
- **🦠 Plant Disease Detection** — Upload a photo of an affected leaf to identify the disease and get treatment advice, across 45 disease classes spanning Cotton, Rice, Wheat, Maize, and Sugarcane.
- **💧 Supporting Recommendations** — Alongside each suggested crop, the app surfaces irrigation type, fertilizer/pesticide guidance, and water footprint data.
- **🤖 AI Chatbot** — A Gemini-powered assistant available on every page, with voice input (speech-to-text) and voice output (text-to-speech) for better accessibility, including support for regional languages.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Crop recommendation model | XGBoost | Handles tabular data well, resistant to overfitting, outputs class probabilities natively — needed for top-3 ranking |
| Disease detection model | TensorFlow/Keras — MobileNetV2 (transfer learning) | Lightweight CNN, pretrained on ImageNet and fine-tuned on leaf images |
| Explainability | SHAP (TreeExplainer) | Explains individual predictions, not just global feature importance |
| Backend | Flask + Flask-CORS | Lightweight, minimal boilerplate for a small set of ML-serving endpoints |
| Data processing | Pandas, NumPy | Standard preprocessing stack |
| Frontend | React + React Router | Single-page app with multi-page navigation |
| UI library | Material UI (MUI v6) | Pre-built, production-quality components |
| HTTP client | Axios | Clean async requests with error handling |
| Chatbot | Gemini API (gemini-pro, fallback gemini-1.5-flash) | LLM for agriculture Q&A, multilingual out of the box |
| Voice | Web Speech API (browser-native) | Speech-to-text and text-to-speech with no extra dependencies |

---

## Architecture

```
User Input (form: temperature, humidity, sunlight, pH, rainfall, soil moisture)
        │
        ▼
   Flask  /predict  ──────►  XGBoost model  ──────►  Top 3 crops + SHAP explanation
                                                       + irrigation/fertilizer/water data

User Input (leaf image upload)
        │
        ▼
   Flask  /predict-disease ──►  MobileNetV2 model  ──►  Disease name + confidence + advice

User query (text or voice)
        │
        ▼
   Gemini API (called directly from frontend) ──►  Response (displayed + read aloud)
```

Both ML models are loaded once **at server startup** and kept in memory, so requests are served without reloading the model on every call.

---

## Project Structure

```
sih-ver1/
├── backend/
│   ├── application.py                     # Flask app: routes, model loading, inference
│   ├── Datasets/
│   │   └── final_enriched_water_footprint_dataset.csv
│   └── crop_disease_weights.weights.h5    # Pretrained/fine-tuned MobileNetV2 weights
└── crop-recommender-ui/
    └── src/
        ├── components/
        │   ├── CropRecommender.js
        │   ├── PredictionForm.jsx
        │   ├── PredictionCard.jsx
        │   └── ShapChart.jsx
        ├── DiseasePrediction/
        │   └── DiseaseModel.js
        └── Chatbot.jsx
```

---

## Dataset

The crop recommendation model is trained on a custom, enriched water-footprint dataset (`final_enriched_water_footprint_dataset.csv`). Beyond the six core input features (temperature, humidity, sunlight hours, pH, rainfall, soil moisture), it carries agronomic and environmental metadata per crop — nutrient requirements (N/P/K), water usage, irrigation type and efficiency, fertilizer/pesticide usage, crop cycle duration, harvest season, and CO2 emissions — which is what powers the extra recommendations shown alongside each crop.

Preprocessing:
- Column names normalized (stripped, lowercased)
- Rows with nulls in key feature/target columns are dropped
- Crop names are label-encoded for the classifier
- No explicit feature scaling — not required for a tree-based model like XGBoost

---

## API Reference

### `POST /predict`
Crop recommendation.

**Request body:**
```json
{
  "temperature": 28,
  "humidity": 65,
  "sunlight_hours": 7,
  "ph": 6.5,
  "rainfall": 120,
  "soil_moisture": 40
}
```

**Response:**
```json
[
  {
    "crop": "Wheat",
    "probability": 0.62,
    "shap_values": { "...": "..." },
    "water_use": "...",
    "fertilizer": "..."
  }
]
```

### `POST /predict-disease`
Plant disease detection.

**Request:** `multipart/form-data` with a `file` field containing the leaf image.

**Response:**
```json
{
  "disease": "...",
  "advice": "...",
  "confidence": 0.87
}
```

---

## Getting Started

### Backend
```bash
cd backend
pip install -r requirements.txt   # flask, flask-cors, xgboost, shap, tensorflow, pandas, numpy, scikit-learn, pillow
python application.py
```
On startup, the app trains the XGBoost crop model from the dataset and loads the MobileNetV2 disease model from its saved weights file.

### Frontend
```bash
cd crop-recommender-ui
npm install
npm start
```

### Chatbot
Add a valid Gemini API key in `Chatbot.jsx` (replace the `YOUR_REAL_API_KEY_HERE` placeholder) for the chatbot feature to work.

---

## Limitations & Future Work

This is a hackathon MVP, so a few things are simplified or incomplete:

- **No train/test split** — the crop model currently trains on the full dataset with no held-out evaluation set.
- **Model retrained on every server restart** — the crop model isn't saved to disk; it's retrained from the CSV each time the server starts.
- **No input validation or authentication** — API endpoints currently accept requests without validation or auth checks.
- **No out-of-distribution handling** — the disease model will still return a prediction even for images that aren't crop leaves.
- **Manual input, not sensor-based** — environmental data is entered via form, not collected from field sensors; live sensor integration is a future goal.
- **Server-dependent, not offline** — the app requires connectivity to reach the Flask backend; on-device/offline inference for low-connectivity rural areas is future scope.
- **No agronomist validation** — recommendations are purely data-driven and have not been reviewed by an agricultural domain expert.

Planned next steps: proper model evaluation and versioning, input validation and auth, offline/edge inference, IoT sensor integration, and a more accessible voice-first interface for low-literacy users.

---

