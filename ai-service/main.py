"""
AI Microservice for Inventory & POS System
Provides demand forecasting and reorder suggestions
"""

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import os

app = FastAPI(
    title="POS AI Service",
    description="AI-powered demand forecasting and reorder suggestions",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class SalesData(BaseModel):
    date: str
    item_id: str
    quantity: int

class ForecastRequest(BaseModel):
    item_id: str
    sales_history: List[SalesData]
    forecast_days: int = 30

class ForecastResponse(BaseModel):
    item_id: str
    forecasted_demand: float
    confidence_interval: tuple[float, float]
    trend: str  # "increasing", "decreasing", "stable"
    recommendations: List[str]

class ReorderRequest(BaseModel):
    item_id: str
    current_stock: int
    sales_history: List[SalesData]
    lead_time_days: int = 7
    service_level: float = 0.95

class ReorderResponse(BaseModel):
    item_id: str
    reorder_point: int
    order_quantity: int
    days_of_stock: float
    urgency: str  # "critical", "medium", "low"
    reason: str

# API Key validation
def verify_api_key(authorization: str = Header(None)):
    api_key = os.getenv("AI_API_KEY", "dev-key-123")
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing API key")

    token = authorization.replace("Bearer ", "")
    if token != api_key:
        raise HTTPException(status_code=401, detail="Invalid API key")

    return token

# Helper functions
def calculate_moving_average(data: List[float], window: int = 7) -> float:
    """Calculate moving average"""
    if len(data) < window:
        return np.mean(data) if data else 0
    return np.mean(data[-window:])

def calculate_trend(data: List[float]) -> str:
    """Determine trend direction"""
    if len(data) < 2:
        return "stable"

    # Simple linear regression
    x = np.arange(len(data))
    y = np.array(data)
    slope = np.polyfit(x, y, 1)[0]

    if slope > 0.1:
        return "increasing"
    elif slope < -0.1:
        return "decreasing"
    else:
        return "stable"

def calculate_std_dev(data: List[float]) -> float:
    """Calculate standard deviation"""
    if len(data) < 2:
        return 0
    return np.std(data)

# Routes
@app.get("/")
def root():
    return {
        "service": "POS AI Service",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.post("/forecast", response_model=ForecastResponse)
def forecast_demand(
    request: ForecastRequest,
    api_key: str = Depends(verify_api_key)
):
    """
    Forecast demand for an item based on historical sales data

    Uses exponential smoothing and moving averages for prediction
    """
    try:
        # Extract quantities from sales history
        quantities = [sale.quantity for sale in request.sales_history]

        if not quantities:
            raise HTTPException(
                status_code=400,
                detail="No sales history provided"
            )

        # Calculate metrics
        avg_daily_demand = np.mean(quantities)
        std_dev = calculate_std_dev(quantities)
        trend = calculate_trend(quantities)

        # Simple forecasting using moving average with trend adjustment
        recent_avg = calculate_moving_average(quantities, window=7)

        # Adjust for trend
        trend_factor = 1.0
        if trend == "increasing":
            trend_factor = 1.1
        elif trend == "decreasing":
            trend_factor = 0.9

        # Forecast
        forecasted_demand = recent_avg * trend_factor * request.forecast_days

        # Confidence interval (95%)
        margin = 1.96 * std_dev * np.sqrt(request.forecast_days)
        confidence_lower = max(0, forecasted_demand - margin)
        confidence_upper = forecasted_demand + margin

        # Generate recommendations
        recommendations = []

        if trend == "increasing":
            recommendations.append("Demand is growing - consider increasing stock levels")
        elif trend == "decreasing":
            recommendations.append("Demand is declining - avoid overstocking")

        if std_dev / avg_daily_demand > 0.5 if avg_daily_demand > 0 else False:
            recommendations.append("High demand variability - maintain safety stock")

        if avg_daily_demand < 1:
            recommendations.append("Low sales volume - consider promotions")

        return ForecastResponse(
            item_id=request.item_id,
            forecasted_demand=round(forecasted_demand, 2),
            confidence_interval=(
                round(confidence_lower, 2),
                round(confidence_upper, 2)
            ),
            trend=trend,
            recommendations=recommendations
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/reorder", response_model=ReorderResponse)
def suggest_reorder(
    request: ReorderRequest,
    api_key: str = Depends(verify_api_key)
):
    """
    Calculate reorder point and quantity based on sales data

    Uses EOQ (Economic Order Quantity) model and safety stock calculations
    """
    try:
        # Extract quantities
        quantities = [sale.quantity for sale in request.sales_history]

        if not quantities:
            raise HTTPException(
                status_code=400,
                detail="No sales history provided"
            )

        # Calculate metrics
        avg_daily_demand = np.mean(quantities)
        std_dev = calculate_std_dev(quantities)

        # Safety stock (for service level)
        # Z-score for 95% service level ≈ 1.65
        z_score = 1.65 if request.service_level >= 0.95 else 1.28
        safety_stock = z_score * std_dev * np.sqrt(request.lead_time_days)

        # Reorder point
        reorder_point = (avg_daily_demand * request.lead_time_days) + safety_stock

        # Economic Order Quantity (simplified - assumes holding and ordering costs)
        # Using Wilson's formula: EOQ = sqrt(2DS/H)
        # Simplified: order for 2 weeks of demand
        order_quantity = avg_daily_demand * 14

        # Days of stock remaining
        days_of_stock = request.current_stock / avg_daily_demand if avg_daily_demand > 0 else 999

        # Determine urgency
        if request.current_stock <= reorder_point:
            if days_of_stock < request.lead_time_days:
                urgency = "critical"
                reason = f"Stock below reorder point with only {days_of_stock:.1f} days remaining"
            else:
                urgency = "medium"
                reason = f"Stock at reorder point - order soon"
        else:
            urgency = "low"
            reason = f"Stock sufficient for {days_of_stock:.1f} days"

        return ReorderResponse(
            item_id=request.item_id,
            reorder_point=int(np.ceil(reorder_point)),
            order_quantity=int(np.ceil(order_quantity)),
            days_of_stock=round(days_of_stock, 1),
            urgency=urgency,
            reason=reason
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/batch-forecast")
def batch_forecast(
    items: List[ForecastRequest],
    api_key: str = Depends(verify_api_key)
):
    """Forecast demand for multiple items in batch"""
    results = []

    for item_request in items:
        try:
            forecast = forecast_demand(item_request, api_key)
            results.append(forecast)
        except Exception as e:
            results.append({
                "item_id": item_request.item_id,
                "error": str(e)
            })

    return {"forecasts": results}

@app.post("/batch-reorder")
def batch_reorder(
    items: List[ReorderRequest],
    api_key: str = Depends(verify_api_key)
):
    """Calculate reorder suggestions for multiple items in batch"""
    results = []

    for item_request in items:
        try:
            suggestion = suggest_reorder(item_request, api_key)
            results.append(suggestion)
        except Exception as e:
            results.append({
                "item_id": item_request.item_id,
                "error": str(e)
            })

    return {"suggestions": results}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
