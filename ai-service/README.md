# AI Forecasting Microservice

FastAPI-based microservice for demand forecasting and reorder suggestions.

## Features

- **Demand Forecasting**: Predict future demand based on historical sales
- **Reorder Suggestions**: Calculate optimal reorder points and quantities
- **Batch Processing**: Process multiple items at once
- **Trend Analysis**: Identify sales trends (increasing, decreasing, stable)
- **Safety Stock Calculation**: Maintain service levels

## Installation

```bash
pip install -r requirements.txt
```

## Running

```bash
python main.py
```

The service will start on `http://localhost:8000`

## API Documentation

Once running, visit:
- API Docs: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Endpoints

### POST /forecast
Forecast demand for an item

```json
{
  "item_id": "uuid",
  "sales_history": [
    {"date": "2024-01-01", "item_id": "uuid", "quantity": 10},
    {"date": "2024-01-02", "item_id": "uuid", "quantity": 15}
  ],
  "forecast_days": 30
}
```

### POST /reorder
Get reorder suggestions

```json
{
  "item_id": "uuid",
  "current_stock": 50,
  "sales_history": [...],
  "lead_time_days": 7,
  "service_level": 0.95
}
```

## Authentication

Set the `AI_API_KEY` environment variable:

```bash
export AI_API_KEY=your-secret-key
```

Include in requests:
```
Authorization: Bearer your-secret-key
```

## Deployment

### Docker

```bash
docker build -t pos-ai-service .
docker run -p 8000:8000 -e AI_API_KEY=your-key pos-ai-service
```

### Railway/Render

Deploy directly from Git repository.

## Algorithm Details

### Demand Forecasting
- Uses exponential smoothing with trend adjustment
- Calculates 95% confidence intervals
- Analyzes trend direction using linear regression

### Reorder Point
- ROP = (Average Daily Demand × Lead Time) + Safety Stock
- Safety Stock = Z-score × σ × √Lead Time
- Default service level: 95% (Z = 1.65)

### Order Quantity
- Simplified EOQ model
- Defaults to 2 weeks of average demand
- Can be customized based on holding/ordering costs
