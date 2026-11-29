import math
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, Field


app = FastAPI(
    title="Stellar AI Service",
    description="AI-powered recommendations and search for Stellar e-commerce",
    version="1.1.0",
)


class ProductInput(BaseModel):
    id: str
    name: str
    category: str
    description: str = ""
    price: float = 0
    rating: float = 0
    stock: int = 0
    tags: list[str] = Field(default_factory=list)


class InteractionInput(BaseModel):
    productId: str
    eventType: Literal["product_view", "add_to_cart", "purchase"]
    createdAt: datetime


class RecommendationRequest(BaseModel):
    products: list[ProductInput]
    interactions: list[InteractionInput] = Field(default_factory=list)
    limit: int = Field(default=8, ge=1, le=20)


STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for",
    "from", "in", "is", "it", "of", "on", "or", "the", "to",
    "with", "your", "this", "that", "everyday", "designed",
}


EVENT_WEIGHTS = {
    "product_view": 1.0,
    "add_to_cart": 3.0,
    "purchase": 4.5,
}


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return [word for word in words if word not in STOP_WORDS and len(word) > 1]


def product_tokens(product: ProductInput) -> list[str]:
    content = " ".join([
        product.name,
        product.category,
        product.description,
        " ".join(product.tags),
    ])

    return tokenize(content)


def build_product_vectors(products: list[ProductInput]):
    documents = {
        product.id: Counter(product_tokens(product))
        for product in products
    }

    document_frequency = Counter()

    for words in documents.values():
        document_frequency.update(words.keys())

    total_documents = max(len(products), 1)
    vectors = {}

    for product_id, words in documents.items():
        vector = {}

        for word, frequency in words.items():
            term_frequency = 1 + math.log(frequency)
            inverse_frequency = math.log(
                (total_documents + 1) /
                (document_frequency[word] + 1)
            ) + 1

            vector[word] = term_frequency * inverse_frequency

        vectors[product_id] = vector

    return vectors


def normalize_vector(vector: dict[str, float]):
    magnitude = math.sqrt(sum(value * value for value in vector.values()))

    if magnitude == 0:
        return {}

    return {
        word: value / magnitude
        for word, value in vector.items()
    }


def cosine_similarity(first: dict[str, float], second: dict[str, float]):
    if not first or not second:
        return 0.0

    smaller, larger = (
        (first, second) if len(first) < len(second) else (second, first)
    )

    return sum(
        value * larger.get(word, 0.0)
        for word, value in smaller.items()
    )


def popular_recommendations(products: list[ProductInput], limit: int):
    available = [product for product in products if product.stock > 0]

    ranked = sorted(
        available,
        key=lambda product: (
            product.rating,
            product.stock,
        ),
        reverse=True,
    )

    return {
        "mode": "popular",
        "recommendations": [
            {
                "productId": product.id,
                "score": round(product.rating / 5, 4),
                "reason": "A popular pick to help you get started.",
            }
            for product in ranked[:limit]
        ],
    }


def rank_personalized(
    products: list[ProductInput],
    interactions: list[InteractionInput],
    limit: int,
):
    product_map = {product.id: product for product in products}

    valid_interactions = [
        event for event in interactions
        if event.productId in product_map
    ]

    if not valid_interactions:
        return popular_recommendations(products, limit)

    vectors = build_product_vectors(products)

    user_profile = defaultdict(float)
    category_preferences = defaultdict(float)
    interacted_ids = set()

    now = datetime.now(timezone.utc)

    for event in valid_interactions:
        product = product_map[event.productId]
        interacted_ids.add(event.productId)

        event_date = event.createdAt

        if event_date.tzinfo is None:
            event_date = event_date.replace(tzinfo=timezone.utc)

        age_days = max(
            0,
            (now - event_date.astimezone(timezone.utc)).total_seconds()
            / 86400,
        )

        recency_weight = math.exp(-age_days / 60)
        behavior_weight = EVENT_WEIGHTS[event.eventType]
        weight = behavior_weight * recency_weight

        category_preferences[product.category] += weight

        for word, value in vectors.get(event.productId, {}).items():
            user_profile[word] += value * weight

    normalized_profile = normalize_vector(user_profile)

    if not normalized_profile:
        return popular_recommendations(products, limit)

    max_category_preference = max(category_preferences.values(), default=1)

    candidates = [
        product for product in products
        if product.stock > 0 and product.id not in interacted_ids
    ]

    if not candidates:
        candidates = [
            product for product in products
            if product.stock > 0
        ]

    ranked = []

    for product in candidates:
        similarity = cosine_similarity(
            normalize_vector(vectors.get(product.id, {})),
            normalized_profile,
        )

        category_score = (
            category_preferences.get(product.category, 0)
            / max_category_preference
        )

        rating_score = max(0, min(product.rating, 5)) / 5

        final_score = (
            similarity * 0.72
            + category_score * 0.20
            + rating_score * 0.08
        )

        ranked.append({
            "productId": product.id,
            "score": round(final_score, 4),
            "reason": (
                f"Because you've shown interest in {product.category}."
            ),
        })

    ranked.sort(key=lambda item: item["score"], reverse=True)

    return {
        "mode": "personalized",
        "recommendations": ranked[:limit],
    }


@app.get("/health")
def health_check():
    return {
        "status": "success",
        "message": "Stellar AI service is running",
    }


@app.post("/recommendations/rank")
def get_recommendations(request: RecommendationRequest):
    result = rank_personalized(
        request.products,
        request.interactions,
        request.limit,
    )

    return {
        "success": True,
        **result,
    }
