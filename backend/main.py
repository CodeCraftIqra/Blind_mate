
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
from PIL import Image
import io

app = FastAPI()

# Add CORS middleware to allow frontend to communicate with the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For production, specify your frontend's origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# This is a simple dictionary to simulate currency recognition
# In a real application, you would use a trained model
CURRENCY_SAMPLES = {
    "red": "10 rupee note",
    "green": "100 rupee note",
    "purple": "2000 rupee note",
    "orange": "200 rupee note",
    "blue": "50 rupee note",
    "yellow": "500 rupee note",
    "brown": "20 rupee note",
    "silver": "5 rupee coin",
    "gold": "10 rupee coin",
}

def get_dominant_color(image):
    # Convert image to BGR color space if it's not already
    if len(image.shape) < 3:
        image = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
    
    # Resize image to reduce computation
    resized = cv2.resize(image, (100, 100))
    
    # Reshape the image to be a list of pixels
    pixels = resized.reshape(-1, 3)
    
    # Convert to float32
    pixels = np.float32(pixels)
    
    # Define criteria for K-means
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 100, 0.85)
    
    # K-means clustering to find dominant colors
    _, labels, centers = cv2.kmeans(pixels, 5, None, criteria, 10, cv2.KMEANS_RANDOM_CENTERS)
    
    # Convert back to uint8
    centers = np.uint8(centers)
    
    # Get the most frequent color
    dominant_color = centers[np.argmax(np.bincount(labels.flatten()))]
    
    # Convert BGR to RGB
    dominant_color_rgb = dominant_color[::-1]
    
    # Map to basic color name
    color_names = {
        "red": ([150, 0, 0], [255, 50, 50]),
        "green": ([0, 100, 0], [50, 255, 50]),
        "blue": ([0, 0, 150], [50, 50, 255]),
        "yellow": ([150, 150, 0], [255, 255, 50]),
        "orange": ([200, 100, 0], [255, 150, 50]),
        "purple": ([100, 0, 100], [200, 50, 200]),
        "brown": ([100, 50, 0], [150, 100, 50]),
        "silver": ([150, 150, 150], [200, 200, 200]),
        "gold": ([200, 180, 0], [255, 215, 100]),
    }
    
    # Find the closest color name
    closest_color = None
    min_distance = float("inf")
    
    for color_name, (lower, upper) in color_names.items():
        lower = np.array(lower)
        upper = np.array(upper)
        
        if all(dominant_color_rgb >= lower) and all(dominant_color_rgb <= upper):
            # Calculate distance from color center
            center = (np.array(lower) + np.array(upper)) / 2
            distance = np.sum((dominant_color_rgb - center) ** 2)
            
            if distance < min_distance:
                min_distance = distance
                closest_color = color_name
    
    return closest_color or "unknown"

def recognize_currency(image):
    # Pre-process the image
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    
    # Detect edges
    edges = cv2.Canny(blurred, 50, 150)
    
    # Detect dominant color
    dominant_color = get_dominant_color(image)
    
    # In a real application, you would use a trained model
    # For this example, we're using the dominant color to simulate currency recognition
    currency = CURRENCY_SAMPLES.get(dominant_color, "unknown currency")
    
    return currency

@app.post("/recognize-currency/")
async def recognize_currency_endpoint(file: UploadFile = File(...)):
    # Validate file
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Read image file
    contents = await file.read()
    
    try:
        # Convert to CV2 image
        image = Image.open(io.BytesIO(contents))
        image_np = np.array(image)
        
        # Convert RGB to BGR (OpenCV format)
        if len(image_np.shape) == 3 and image_np.shape[2] == 3:
            image_np = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
        
        # Recognize currency
        currency = recognize_currency(image_np)
        
        return {"currency": currency}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing image: {str(e)}")

@app.get("/")
async def root():
    return {"message": "Currency Recognition API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
