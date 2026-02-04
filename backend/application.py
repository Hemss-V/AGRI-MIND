import os
import io
import traceback
import collections.abc
import pandas as pd
import numpy as np
import shap
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier
from PIL import Image
import tensorflow as tf
from tensorflow import keras

# --- Flask App Setup ---
app = Flask(__name__)
CORS(app)

# ==========================================
# PART 1: CROP RECOMMENDATION CONFIG (XGBoost)
# ==========================================
CROP_MODEL = None
le = None
df = None
explainer = None
FEATURE_COLS = ["temperature", "humidity", "sunlight_hours", "ph", "rainfall", "soil_moisture"]

# ==========================================
# PART 2: DISEASE PREDICTION CONFIG (TensorFlow)
# ==========================================
os.environ["KERAS_BACKEND"] = "tensorflow"
tf.keras.utils.set_random_seed(42)

DISEASE_MODEL = None
DISEASE_WEIGHTS_PATH = "crop_disease_weights.weights.h5"
IMG_SIZE = (224, 224)

# Disease Advice Database
ADVICE_DB = {
    "American Bollworm on Cotton": "Apply insecticides like spinosad or emamectin benzoate. Implement a crop rotation schedule to break the life cycle.",
    "Anthracnose on Cotton": "Use a fungicide with active ingredients such as azoxystrobin or pyraclostrobin. Improve air circulation and remove infected plant debris.",
    "Army worm": "Use biological controls like Bacillus thuringiensis (Bt) or insecticides such as chlorantraniliprole. Monitor fields regularly.",
    "Becterial Blight in Rice": "Use copper-based bactericides. Avoid excessive nitrogen fertilizer. Plant resistant varieties.",
    "Brownspot": "Use fungicides like Mancozeb. Manage nitrogen and potassium levels in the soil.",
    "Common_Rust": "Use a fungicide containing azoxystrobin or pyraclostrobin. Plant rust-resistant maize varieties.",
    "Cotton Aphid": "Use insecticidal soap or horticultural oil. For severe infestations, apply a systemic insecticide. Encourage natural predators like ladybugs.",
    "Flag Smut": "Use seed treatments with fungicides like carboxin. Plant resistant varieties and practice crop rotation.",
    "Gray Leaf Spot": "Apply a fungicide. Practice crop rotation and use residue management to reduce inoculum.",
    "Healthy Maize": "Your maize is healthy! No treatment needed. Keep up the good work.",
    "Healthy Wheat": "Your wheat is healthy! No treatment needed. Keep up the good work.",
    "Healthy cotton": "Your cotton is healthy! No treatment needed. Keep up the good work.",
    "Leaf Curl": "No direct chemical cure; focus on controlling the whitefly vector. Use insecticides to manage whitefly populations. Remove and destroy severely infected plants.",
    "Leaf smut": "Use seed treatments with fungicides like carboxin. Practice crop rotation.",
    "Mosaic sugarcane": "No cure; use disease-free planting material. Rogue out and destroy infected plants.",
    "RedRot sugarcane": "Use disease-free sets for planting. Plant resistant varieties and practice crop rotation.",
    "RedRust sugarcane": "Use fungicides and plant resistant sugarcane varieties.",
    "Rice Blast": "Apply a fungicide at early stages. Use resistant varieties and avoid excessive nitrogen.",
    "Sugarcane Healthy": "Your sugarcane is healthy! No treatment needed. Keep up the good work.",
    "Tungro": "No chemical cure for the disease itself; focus on controlling the green leafhopper vector using insecticides.",
    "Wheat Brown leaf Rust": "Apply fungicides. Plant rust-resistant wheat varieties.",
    "Wheat Stem fly": "Use systemic insecticides as a seed or soil treatment.",
    "Wheat aphid": "Use biological controls like ladybugs. For severe cases, apply insecticides.",
    "Wheat black rust": "Use fungicides. Plant rust-resistant varieties, as this rust can be very destructive.",
    "Wheat leaf blight": "Apply fungicides. Practice good sanitation by removing crop residue.",
    "Wheat mite": "Use miticides. Proper irrigation and management of weeds can help.",
    "Wheat powdery mildew": "Apply fungicides. Plant resistant varieties. Improve air circulation.",
    "Wheat scab": "Apply fungicides during flowering. Use crop rotation and manage residue.",
    "Wheat Yellow_Rust": "Apply fungicides at the first sign of disease. Plant resistant varieties.",
    "Wilt": "Improve soil drainage. Use resistant varieties and practice crop rotation. Remove and destroy infected plants.",
    "Yellow Rust Sugarcane": "Use fungicides and plant resistant varieties.",
    "bacterial blight in Cotton": "Use copper-based bactericides. Avoid excessive nitrogen fertilizer. Plant resistant varieties.",
    "bollrot on Cotton": "Apply fungicides, especially during wet conditions. Ensure proper plant spacing and balanced fertilizer application.",
    "bollworm on Cotton": "Use insecticides like pyrethroids or carbamates. Monitor for egg laying and larva presence.",
    "cotton mealy bug": "Use horticultural oils or neem oil. For severe cases, use systemic insecticides. Release parasitic wasps.",
    "cotton whitefly": "Apply insecticides that target whiteflies. Use yellow sticky traps to monitor and reduce populations.",
    "maize ear rot": "Use resistant hybrids. Ensure proper fertilization to avoid plant stress.",
    "maize fall armyworm": "Use insecticides like chlorantraniliprole. Implement biological controls using parasitic wasps.",
    "maize stem borer": "Use systemic insecticides. Promote natural enemies and practice crop rotation.",
    "pink bollworm in cotton": "Use mating disruption with pheromone lures. Apply insecticides in conjunction with other controls.",
    "red cotton bug": "Use contact insecticides. Clean up plant debris to remove overwintering sites.",
    "thirps on cotton": "Use insecticidal sprays with ingredients like spinosad or imidacloprid. Use blue sticky traps to monitor and control adult populations."
}
CLASS_NAMES = list(ADVICE_DB.keys())

# ==========================================
# HELPER FUNCTIONS
# ==========================================

def get_value(data, key, unit="", precision=2):
    """Helper to safely get and format data from the dataframe row."""
    val = data.get(key)
    if pd.isna(val) or val is None: return "N/A"
    if isinstance(val, (int, float)): return f"{round(val, precision)} {unit}".strip()
    return str(val).strip().capitalize()

def convert_to_native_types(obj):
    """Helper for JSON serialization."""
    if isinstance(obj, collections.abc.Mapping):
        return {key: convert_to_native_types(value) for key, value in obj.items()}
    elif isinstance(obj, collections.abc.Sequence) and not isinstance(obj, str):
        return [convert_to_native_types(item) for item in obj]
    elif isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    return obj

def preprocess_image(image_bytes):
    """Converts image bytes to a TensorFlow tensor."""
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        img = img.resize(IMG_SIZE)
        img_array = np.array(img) / 255.0
        img_array = np.expand_dims(img_array, axis=0)
        return img_array
    except Exception as e:
        print(f"Error during image preprocessing: {e}")
        return None

# ==========================================
# LOADERS
# ==========================================

def load_crop_recommender():
    """Load the CSV dataset and Train the XGBoost Model."""
    global df, CROP_MODEL, le, explainer
    try:
        print("🌱 Loading Crop Recommender Data...")
        df = pd.read_csv("./Datasets/final_enriched_water_footprint_dataset.csv")
        df.columns = df.columns.str.strip().str.lower()
        if 'rec_crop' not in df.columns and 'crop' in df.columns:
            df.rename(columns={'crop': 'rec_crop'}, inplace=True)
        df.dropna(subset=["rec_crop"] + FEATURE_COLS, inplace=True)

        le = LabelEncoder()
        X = df[FEATURE_COLS]
        y = le.fit_transform(df["rec_crop"])

        CROP_MODEL = XGBClassifier(
            objective="multi:softprob",
            num_class=len(le.classes_),
            n_estimators=200,
            learning_rate=0.1,
            max_depth=6,
            subsample=0.8,
            colsample_bytree=0.8,
            use_label_encoder=False,
            eval_metric='mlogloss',
            random_state=42
        )
        CROP_MODEL.fit(X, y)
        explainer = shap.TreeExplainer(CROP_MODEL)
        print("✅ Crop Recommender Loaded Successfully.")
    except Exception as e:
        print(f"❌ Error loading Crop Recommender: {e}")
        print(traceback.format_exc())

def load_disease_model():
    """Re-builds the TF model architecture and loads weights."""
    global DISEASE_MODEL
    try:
        print("🦠 Loading Disease Prediction Model...")
        NUM_CLASSES = 45 # Hardcoded to match weights
        
        base_model = tf.keras.applications.MobileNetV2(
            weights='imagenet', 
            include_top=False, 
            input_shape=(*IMG_SIZE, 3)
        )
        # Freeze layers exactly as in training script
        for layer in base_model.layers[:-20]:
            layer.trainable = False
        for layer in base_model.layers[-20:]:
            layer.trainable = True

        x = base_model.output
        x = tf.keras.layers.GlobalAveragePooling2D()(x)
        x = tf.keras.layers.Dropout(0.3)(x)
        x = tf.keras.layers.Dense(128, activation='relu')(x)
        output = tf.keras.layers.Dense(NUM_CLASSES, activation='softmax')(x)
        
        DISEASE_MODEL = tf.keras.Model(inputs=base_model.input, outputs=output)
        
        if os.path.exists(DISEASE_WEIGHTS_PATH):
            DISEASE_MODEL.load_weights(DISEASE_WEIGHTS_PATH)
            print("✅ Disease Model Loaded Successfully!")
        else:
            print(f"❌ Error: Weights file not found at {DISEASE_WEIGHTS_PATH}")
    except Exception as e:
        print(f"❌ Error loading Disease Model: {e}")
        print(traceback.format_exc())

# ==========================================
# ROUTES
# ==========================================

@app.route('/predict', methods=['POST'])
def predict_crop():
    """
    Endpoint 1: Crop Recommendation
    Expects JSON with: temperature, humidity, sunlight_hours, ph, rainfall, soil_moisture
    """
    try:
        req_data = request.get_json()
        processed_data = {key: float(value) for key, value in req_data.items() if key in FEATURE_COLS}
        input_data = pd.DataFrame([processed_data])[FEATURE_COLS]

        all_probas = CROP_MODEL.predict_proba(input_data)[0]
        top_3_indices = np.argsort(all_probas)[-3:][::-1]

        shap_explanation = explainer(input_data)

        predictions = []
        for index in top_3_indices:
            crop_name = le.inverse_transform([index])[0]
            confidence_score = all_probas[index] * 100
            crop_data = df[df['rec_crop'] == crop_name].iloc[0].to_dict()
            shap_values_for_class = shap_explanation.values[0, :, index]

            # SHAP calculations
            shap_chart_data = []
            total_abs_impact = np.sum(np.abs(shap_values_for_class))
            if total_abs_impact > 0:
                percentage_impact = (shap_values_for_class / total_abs_impact) * 100
            else:
                percentage_impact = np.zeros_like(shap_values_for_class)

            for i, feature in enumerate(FEATURE_COLS):
                shap_chart_data.append({
                    "name": feature.replace('_', ' ').title(),
                    "contribution": percentage_impact[i]
                })

            top_features_indices = np.argsort(np.abs(shap_values_for_class))[-3:][::-1]
            top_features = [FEATURE_COLS[i].replace('_', ' ').title() for i in top_features_indices]
            interpretation = f"{crop_name.title()} recommended due to {', '.join(top_features)}."

            prediction_details = {
                "cropDetails": {
                    "CropName": crop_name.title(),
                    "Confidence": f"{confidence_score:.2f}%"
                },
                "interpretation": interpretation,
                "shapChartData": shap_chart_data,
                "nutrientFertilizer": {
                    "N": get_value(crop_data, 'n', 'kg/ha'),
                    "P": get_value(crop_data, 'p', 'kg/ha'),
                    "K": get_value(crop_data, 'k', 'kg/ha'),
                    "Fertilizer": get_value(crop_data, 'fuzzy_fert'),
                    "Fertilizer Use": get_value(crop_data, 'fertilizer use (kg/ha)', 'kg/ha'),
                    "Pesticide Usage": get_value(crop_data, 'pesticide_usage_ml', 'ml')
                },
                "waterIrrigation": {
                    "Total Water Use": get_value(crop_data, 'water use (m³/kg)', 'm³/kg'),
                    "Green Water Use": get_value(crop_data, 'green water use (m³/kg)', 'm³/kg'),
                    "Blue Water Use": get_value(crop_data, 'blue water use (m³/kg)', 'm³/kg'),
                    "Grey Water Pollution": get_value(crop_data, 'water pollution (grey water) (m³/kg)', 'm³/kg'),
                    "Irrigation Type": get_value(crop_data, 'irrigation type'),
                    "Irrigation Efficiency": get_value(crop_data, 'irrigation efficiency (%)', '%'),
                    "Water-Saving Practices": get_value(crop_data, 'water-saving practices')
                },
                "cyclePostHarvest": {
                    "Crop Cycle Duration": get_value(crop_data, 'crop cycle duration (days)', 'days'),
                    "Harvest Season": get_value(crop_data, 'harvest season'),
                    "Post-Harvest Processing": get_value(crop_data, 'post-harvest processing (liters/kg)', 'liters/kg'),
                    "CO2 Emission": get_value(crop_data, 'co2 emission (kg/ha)', 'kg/ha')
                },
                "actionableRecommendations": {
                    "Fertilizer": get_value(crop_data, 'fuzzy_fert'),
                    "Nutrient Application": f"Apply N: {get_value(crop_data, 'n')} kg/ha, P: {get_value(crop_data, 'p')} kg/ha, K: {get_value(crop_data, 'k')} kg/ha",
                    "Irrigation Strategy": get_value(crop_data, 'irrigation type'),
                    "Input Conditions": f"Soil Moisture: {get_value(req_data, 'soil_moisture')}, Rainfall: {get_value(req_data, 'rainfall')}"
                }
            }
            predictions.append(prediction_details)

        return jsonify(convert_to_native_types(predictions))

    except Exception as e:
        print(f"Error during crop prediction: {e}")
        print(traceback.format_exc())
        return jsonify({"error": "An internal server error occurred."}), 500


@app.route('/predict-disease', methods=['POST'])
def predict_disease():
    """
    Endpoint 2: Disease Prediction
    Expects Multipart Form Data with key 'file'
    """
    if DISEASE_MODEL is None:
        return jsonify({"error": "Disease model not loaded. Check server logs."}), 500

    if 'file' not in request.files:
        return jsonify({"error": "No file part in the request"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    image_bytes = file.read()
    processed_image = preprocess_image(image_bytes)
    
    if processed_image is None:
        return jsonify({"error": "Failed to process image"}), 400

    # TF Prediction
    predictions = DISEASE_MODEL.predict(processed_image)
    predicted_class_index = np.argmax(predictions, axis=1)[0]
    
    predicted_class_name = CLASS_NAMES[predicted_class_index]
    advice = ADVICE_DB.get(predicted_class_name, "No specific advice found for this disease.")

    response = {
        "disease": predicted_class_name,
        "advice": advice,
        "confidence": float(predictions[0][predicted_class_index])
    }
    
    return jsonify(response)

if __name__ == '__main__':
    # Load both engines before starting the server
    load_crop_recommender()
    load_disease_model()
    
    app.run(host='0.0.0.0', port=5000, debug=True)