
# Currency Recognition Backend

This is the backend service for the Blind-Mate Currency Recognition feature. It provides an API endpoint to recognize Indian currency notes from images.

## Setup Instructions

1. Install Python 3.8 or higher

2. Create a virtual environment:
   ```
   python -m venv venv
   ```

3. Activate the virtual environment:
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`

4. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

5. Run the server:
   ```
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

The API will be available at: http://localhost:8000

## API Endpoints

### POST /recognize-currency/

Recognizes currency from an uploaded image.

- Request: Multipart form with a file field named 'file'
- Response: JSON object with the recognized currency
  ```json
  {
    "currency": "100 rupee note"
  }
  ```

## Notes

This example uses a very simplistic approach based on dominant colors to identify currencies. In a production environment, you should use:

1. A properly trained machine learning model (e.g., CNN)
2. More comprehensive preprocessing
3. Better validation and error handling
4. Secure authentication and rate limiting
